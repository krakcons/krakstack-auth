import { Effect, Redacted, Schema } from "effect";
import { Command, Component, Query } from "effect/ui";
import { apiKeyReferrers } from "../api-key.js";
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
  ApiKeyWriteResult as Result,
} from "./schema.js";

export const apiKeyTarget = ({ scope, ownerId, baseUrl }: ApiKeyPanelProps) => ({
  scope,
  ownerId,
  baseUrl,
});
export const apiKeyTargetKey = ({ scope, ownerId, baseUrl }: ApiKeyPanelProps) =>
  JSON.stringify([scope, ownerId, baseUrl]);

const managedApiKeyChanges = new EventTarget();

export const subscribeManagedApiKeyChanges = (
  target: typeof ApiKeyTarget.Type,
  refresh: () => void,
) => {
  const key = apiKeyTargetKey(target);
  managedApiKeyChanges.addEventListener(key, refresh);
  return () => managedApiKeyChanges.removeEventListener(key, refresh);
};

export const loadManagedApiKeys = ({ scope, baseUrl, ownerId }: typeof ApiKeyTarget.Type) =>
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
        metadata: { allowedOrigins: apiKeyReferrers(key.metadata) },
        rateLimitEnabled: key.rateLimitEnabled,
        rateLimitMax: key.rateLimitMax,
        rateLimitTimeWindow: key.rateLimitTimeWindow,
        requestCount: key.requestCount,
      })),
    ),
    Effect.mapError(() => "ApiKeysUnavailable" as const),
  );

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
  static live = this.toLayer(loadManagedApiKeys);
}

export class WriteManagedApiKey extends Command.Service<WriteManagedApiKey>()(
  "auth/WriteManagedApiKey",
  {
    args: { target: ApiKeyTarget, write: ApiKeyWrite },
    success: Result,
  },
) {
  static live = this.toLayer(({ target, write }) =>
    Effect.gen(function* () {
      const { scope, baseUrl, ownerId } = target;
      const client = yield* authHttpClient(baseUrl);
      let result: typeof Result.Type;
      switch (write._tag) {
        case "Create": {
          const { name, permissions, referrers } = write.fields;
          const payload = { configId: scope, name, permissions, referrers };
          const created = yield* client.authExtra.createApiKey({
            payload: scope === "organization" ? { ...payload, organizationId: ownerId } : payload,
          });
          result = Result.Created({ secret: Redacted.make(created.key) });
          break;
        }
        case "Edit":
          yield* client.authExtra.updateApiKey({
            params: { keyId: write.keyId },
            payload: { configId: scope, ...write.fields },
          });
          result = Result.Saved();
          break;
        case "Delete":
          yield* client.auth.apiKeyDelete({
            payload: { configId: scope, keyId: write.keyId },
          });
          result = Result.Removed();
          break;
      }
      yield* ListManagedApiKeys.invalidate(target);
      yield* Effect.sync(() => managedApiKeyChanges.dispatchEvent(new Event(apiKeyTargetKey(target))));
      return result;
    }).pipe(Effect.orElseSucceed(() => Result.WriteFailed({ operation: write._tag }))),
  );
}

export const managedApiKeyLayers = [ListManagedApiKeys.live, WriteManagedApiKey.live] as const;

const defaultFeedback = {
  en: {
    invalidName: "Enter a name for the API key.",
    save: "Submit",
    saved: "API key updated",
    removed: "API key deleted",
    copyFailed: "Could not copy the API key. Copy it manually.",
  },
  fr: {
    invalidName: "Saisissez un nom pour la clé API.",
    save: "Soumettre",
    saved: "Clé API mise à jour",
    removed: "Clé API supprimée",
    copyFailed: "Impossible de copier la clé API. Copiez-la manuellement.",
  },
};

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
  const defaults = defaultFeedback[locale];
  const feedback = {
    invalidName: overrides.auth_api_key_name_required ?? defaults.invalidName,
    save: overrides.form_submit ?? defaults.save,
    saved: overrides.audit_event_api_key_updated ?? defaults.saved,
    removed: overrides.audit_event_api_key_deleted ?? defaults.removed,
    copyFailed: overrides.auth_api_key_copy_failed ?? defaults.copyFailed,
  };
  return { messages, feedback, locale };
};

export const apiKeyPanelHeading = (
  props: ApiKeyPanelProps,
  screen: ApiKeyPanelModel["screen"],
  m = apiKeyCopy(props).messages,
): { title: string; description: string } => {
  switch (screen) {
    case "list":
      return {
        title: m.user_api_keys_title(),
        description:
          props.scope === "organization"
            ? m.user_api_keys_organization_description({
                name: props.organizationName ?? props.ownerId,
              })
            : m.user_api_keys_description(),
      };
    case "create":
      return {
        title: m.user_api_key_create_title(),
        description: m.user_api_key_create_description(),
      };
    case "edit":
      return { title: m.user_api_key_edit_title(), description: m.user_api_key_edit_description() };
    case "created":
      return {
        title: m.user_api_key_created_title(),
        description: m.user_api_key_created_description(),
      };
  }
};

export const permissionOptions = (props: ApiKeyPanelProps) =>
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
  return Array.from(groups, ([id, options]) => ({
    id,
    label: options[0]?.groupLabel ?? id,
    options: options.map(({ id, label }) => ({ id, label })),
  }));
};

const initialModel = (revision = 0): ApiKeyPanelModel => ({
  screen: "list",
  pending: false,
  revision,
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
  context: Component.Update<ApiKeyPanelModel, PanelMessage, never, ApiKeyPanelProps>,
  message: PanelMessage,
) => ApiKeyPanelModel | Component.Step<ApiKeyPanelModel, PanelMessage, never, WriteManagedApiKey> =
  Component.define(apiKeyPanelOptions).update({
    Create: ($) =>
      $.model.pending || $.model.screen !== "list"
        ? $.model
        : {
            ...initialModel($.model.revision),
            screen: "create",
          },
    Edit: ($, { row }) => {
      if ($.model.pending || $.model.screen !== "list") return $.model;
      return {
        ...initialModel($.model.revision),
        screen: "edit",
        editing: row,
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
      return initialModel($.model.revision);
    },
    FormPending: ($, { pending }) =>
      $.model.screen === "create" || $.model.screen === "edit" ? $.evolve({ pending }) : $.model,
    Created: ($, { secret }) => {
      if ($.model.screen !== "create") {
        Redacted.wipeUnsafe(secret);
        return $.model;
      }
      return { ...initialModel($.model.revision), secret, screen: "created" };
    },
    Saved: ($) =>
      $.model.screen === "edit"
        ? { ...initialModel($.model.revision), feedback: "saved" }
        : $.model,
    Removed: ($) =>
      $.model.pending && $.model.screen === "list"
        ? { ...initialModel($.model.revision + 1), feedback: "removed" }
        : $.model,
    WriteFailed: ($, { operation }) =>
      operation === "Delete" && $.model.screen === "list"
        ? $.evolve({ pending: false, issue: "delete" })
        : $.model,
  });

export const apiKeyPanelBehaviours = {
  init: () => initialModel(),
  update,
};
