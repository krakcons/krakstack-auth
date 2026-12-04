import { Effect, Redacted, Schema } from "effect";
import { Command, Component, Query } from "effect/ui";
import { m } from "@/paraglide/messages";
import { apiKeyReferrers, decodeApiKeyReferrers } from "../api-key.js";
import { authHttpClient } from "../auth-client-api.js";
import {
  organizationMessageFns,
  organizationSwitcherMessages,
} from "../organization-switcher/messages.js";
import {
  resolveUserButtonLocale,
  userButtonMessageFns,
  userButtonMessages,
} from "../user-button/messages.js";
import {
  ApiKeyPanelMessage as Message,
  ApiKeyPanelModel,
  ApiKeyPanelProps,
  ApiKeySummary,
  ApiKeyTarget,
  ApiKeyWrite,
  type Draft,
} from "./schema.js";

export const apiKeyTarget = ({
  scope,
  ownerId,
  baseUrl,
}: ApiKeyPanelProps) => ({ scope, ownerId, baseUrl });

export class ListManagedApiKeys extends Query.Service<ListManagedApiKeys>()(
  "auth/ListManagedApiKeys",
  {
    args: ApiKeyTarget.fields,
    success: Schema.Array(ApiKeySummary),
    error: Schema.Literal("ApiKeysUnavailable"),
    persist: false,
    staleTime: 0,
  },
) {
  static live = this.toLayer(({ scope, baseUrl, ownerId }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.auth.apiKeyList({
          query: {
            configId: scope,
            organizationId: scope === "organization" ? ownerId : undefined,
          },
        }),
      ),
      // Keep the list strictly a projection of the non-secret summary.
      Effect.map(({ apiKeys }) =>
        apiKeys.map((key) => ({
          id: key.id,
          name: key.name,
          start: key.start,
          enabled: key.enabled,
          permissions: key.permissions,
          metadata: key.metadata,
          rateLimitEnabled: key.rateLimitEnabled,
          rateLimitMax: key.rateLimitMax,
          rateLimitTimeWindow: key.rateLimitTimeWindow,
          requestCount: key.requestCount,
        })),
      ),
      Effect.mapError(() => "ApiKeysUnavailable" as const),
    ),
  );
}

export class WriteManagedApiKey extends Command.Service<WriteManagedApiKey>()(
  "auth/WriteManagedApiKey",
  {
    args: { target: ApiKeyTarget, write: ApiKeyWrite },
    success: Message,
  },
) {
  static live = this.toLayer(({ target, write }) =>
    Effect.gen(function* () {
      const { scope, baseUrl, ownerId } = target;
      const client = yield* authHttpClient(baseUrl);
      let result: typeof Message.Type;
      switch (write._tag) {
        case "Create": {
          const { name, permissions, referrers } = write.fields;
          const payload = { configId: scope, name, permissions, referrers };
          const created = yield* client.authExtra.createApiKey({
            payload:
              scope === "organization"
                ? { ...payload, organizationId: ownerId }
                : payload,
          });
          result = Message.Created({ secret: Redacted.make(created.key) });
          break;
        }
        case "Edit":
          yield* client.authExtra.updateApiKey({
            params: { keyId: write.keyId },
            payload: { configId: scope, ...write.fields },
          });
          result = Message.Saved();
          break;
        case "Delete":
          yield* client.auth.apiKeyDelete({
            payload: { configId: scope, keyId: write.keyId },
          });
          result = Message.Removed();
          break;
      }
      yield* ListManagedApiKeys.invalidate(target);
      return result;
    }).pipe(
      Effect.orElseSucceed(() =>
        Message.WriteFailed({ operation: write._tag }),
      ),
    ),
  );
}

export const managedApiKeyLayers = [
  ListManagedApiKeys.live,
  WriteManagedApiKey.live,
] as const;

export const apiKeyCopy = (props: ApiKeyPanelProps) => {
  const locale = resolveUserButtonLocale(props.locale);
  const overrides = Object.fromEntries(
    Object.entries(props.messages ?? {}).flatMap(([key, value]) =>
      value === undefined ? [] : [[key, value]],
    ),
  );
  const messages =
    props.scope === "organization"
      ? organizationMessageFns(organizationSwitcherMessages(overrides, locale))
      : userButtonMessageFns(userButtonMessages(overrides, locale));
  const feedback = {
    invalidName: m.auth_api_key_name_required({}, { locale }),
    save: m.form_submit({}, { locale }),
    saved: m.audit_event_api_key_updated({}, { locale }),
    removed: m.audit_event_api_key_deleted({}, { locale }),
    copyFailed: m.auth_api_key_copy_failed({}, { locale }),
  };
  return { messages, feedback, locale };
};

const permissionOptions = (props: ApiKeyPanelProps) =>
  Object.entries(props.permissions ?? {}).flatMap(([project, actions]) =>
    [...new Set(actions)].map((action) => {
      const separator = action.indexOf(":");
      const group = separator === -1 ? project : action.slice(0, separator);
      const label = separator === -1 ? action : action.slice(separator + 1);
      const labels = props.permissionLabels?.permissions[group];
      return {
        id: JSON.stringify([project, action]),
        project,
        action,
        group,
        groupLabel: labels?.label ?? group,
        label: labels?.actions[label] ?? label,
      };
    }),
  );

export const permissionGroups = (props: ApiKeyPanelProps) => {
  const groups = new Map<string, ReturnType<typeof permissionOptions>>();
  for (const option of permissionOptions(props)) {
    const group = groups.get(option.group);
    if (group) group.push(option);
    else groups.set(option.group, [option]);
  }
  return Array.from(groups);
};

const emptyDraft = (): Draft => ({
  name: "",
  referrers: "",
  enabled: true,
  selected: {},
});
const initialModel = (): ApiKeyPanelModel => ({
  screen: "list",
  draft: emptyDraft(),
  groups: [],
  pending: false,
});

export const apiKeyPanelOptions = {
  name: "ApiKeyManagementPanel",
  props: ApiKeyPanelProps,
  model: ApiKeyPanelModel,
  message: Message,
  restore: false,
} as const;

type PanelMessage = typeof Message.Type;
const update: (
  context: Component.Update<
    ApiKeyPanelModel,
    PanelMessage,
    never,
    ApiKeyPanelProps
  >,
  message: PanelMessage,
) =>
  | ApiKeyPanelModel
  | Component.Step<ApiKeyPanelModel, PanelMessage, never, WriteManagedApiKey> =
  Component.define(apiKeyPanelOptions).update({
    Create: ($) =>
      $.model.pending || $.model.screen !== "list"
        ? $.model
        : {
            ...initialModel(),
            screen: "create",
          },
    Edit: ($, { row }) => {
      if ($.model.pending || $.model.screen !== "list") return $.model;
      const options = permissionOptions($.props).filter(({ project, action }) =>
        row.permissions?.[project]?.includes(action),
      );
      return {
        ...initialModel(),
        screen: "edit",
        editing: row.id,
        draft: {
          name: row.name ?? "",
          referrers: apiKeyReferrers(row.metadata).join("\n"),
          enabled: row.enabled,
          selected: Object.fromEntries(options.map(({ id }) => [id, true])),
        },
        groups: Array.from(new Set(options.map(({ group }) => group))),
      };
    },
    Delete: ($, { keyId }) =>
      $.model.pending || $.model.screen !== "list"
        ? $.model
        : $.evolve({
            pending: true,
            feedback: undefined,
            issue: undefined,
          }).run(
            WriteManagedApiKey.make({
              target: apiKeyTarget($.props),
              write: ApiKeyWrite.Delete({ keyId }),
            }),
          ),
    Back: ($) => {
      if ($.model.pending) return $.model;
      if ($.model.secret) Redacted.wipeUnsafe($.model.secret);
      return initialModel();
    },
    Name: ($, { value }) =>
      $.model.pending
        ? $.model
        : { ...$.model, draft: { ...$.model.draft, name: value } },
    Referrers: ($, { value }) =>
      $.model.pending
        ? $.model
        : { ...$.model, draft: { ...$.model.draft, referrers: value } },
    Enabled: ($, { value }) =>
      $.model.pending
        ? $.model
        : { ...$.model, draft: { ...$.model.draft, enabled: value } },
    Permission: ($, { id, value }) =>
      $.model.pending
        ? $.model
        : {
            ...$.model,
            draft: {
              ...$.model.draft,
              selected: { ...$.model.draft.selected, [id]: value },
            },
          },
    All: ($, { value }) =>
      $.model.pending
        ? $.model
        : {
            ...$.model,
            draft: {
              ...$.model.draft,
              selected: Object.fromEntries(
                permissionOptions($.props).map(({ id }) => [id, value]),
              ),
            },
          },
    Group: ($, { id, open }) => {
      const groups = new Set($.model.groups);
      if (open) groups.add(id);
      else groups.delete(id);
      return { ...$.model, groups: Array.from(groups) };
    },
    Submit: ($) => {
      const { screen, draft, pending, editing } = $.model;
      if (pending || (screen !== "create" && screen !== "edit")) return $.model;
      const name = draft.name.trim();
      if (!name) return $.evolve({ issue: "name", invalidReferrer: undefined });
      const parsed = decodeApiKeyReferrers(draft.referrers);
      if ("invalidReferrer" in parsed) {
        return $.evolve({
          issue: "referrers",
          invalidReferrer: parsed.invalidReferrer,
        });
      }
      // Build a grant only from the current permission catalog; edits include empty projects so all grants can be cleared.
      const grant = new Map<string, string[]>(
        screen === "edit"
          ? Object.keys($.props.permissions ?? {}).map((project) => [
              project,
              [],
            ])
          : [],
      );
      for (const { project, action, id } of permissionOptions($.props)) {
        if (draft.selected[id])
          grant.set(project, [...(grant.get(project) ?? []), action]);
      }
      const fields = {
        name,
        enabled: draft.enabled,
        referrers: parsed.referrers,
        permissions: Object.fromEntries(grant),
      };
      const write =
        screen === "create"
          ? ApiKeyWrite.Create({ fields })
          : editing
            ? ApiKeyWrite.Edit({ keyId: editing, fields })
            : undefined;
      if (!write) return $.model;
      return $.evolve({
        pending: true,
        issue: undefined,
        invalidReferrer: undefined,
      }).run(WriteManagedApiKey.make({ target: apiKeyTarget($.props), write }));
    },
    Created: ($, { secret }) => {
      if (!$.model.pending || $.model.screen !== "create") return $.model;
      return { ...initialModel(), secret, screen: "created" };
    },
    Saved: ($) =>
      $.model.pending && $.model.screen === "edit"
        ? { ...initialModel(), feedback: "saved" }
        : $.model,
    Removed: ($) =>
      $.model.pending && $.model.screen === "list"
        ? { ...initialModel(), feedback: "removed" }
        : $.model,
    WriteFailed: ($, { operation }) =>
      $.evolve({
        pending: false,
        issue:
          operation === "Create"
            ? "create"
            : operation === "Edit"
              ? "edit"
              : "delete",
      }),
  });

export const apiKeyPanelBehaviours = {
  init: initialModel,
  update,
};
