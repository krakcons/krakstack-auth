import { Option, Redacted, Schema } from "effect";
import { Component } from "effect/ui";
import { apiKeyReferrers, decodeApiKeyReferrers } from "../api-key.js";
import {
  apiKeyCopy,
  apiKeyTarget,
  apiKeyTargetKey,
  permissionOptions,
  WriteManagedApiKey,
} from "../api-key-management/index.js";
import { ApiKeyWrite } from "../api-key-management/schema.js";
import {
  ApiKeyFormEvent as Event,
  ApiKeyFormMessage as Message,
  ApiKeyFormModel,
  ApiKeyFormName,
  ApiKeyFormProps,
  type Draft,
} from "./schema.js";

export const apiKeyFormKey = (props: ApiKeyFormProps) =>
  `${apiKeyTargetKey(props)}:${props.keyData?.id ?? ""}`;

const init = (props: ApiKeyFormProps): ApiKeyFormModel => {
  const key = props.keyData;
  return {
    draft: {
      name: key?.name ?? "",
      enabled: key?.enabled ?? true,
      referrers: apiKeyReferrers(key?.metadata).join("\n"),
      selected: Object.fromEntries(
        permissionOptions(props)
          .filter(({ project, action }) => key?.permissions?.[project]?.includes(action))
          .map(({ id }) => [id, true]),
      ),
    },
    pending: false,
    completed: false,
  };
};

const decodeName = Schema.decodeUnknownOption(ApiKeyFormName);

export const apiKeyFormSubmission = (props: ApiKeyFormProps, draft: Draft) => {
  const name = decodeName(draft.name);
  if (Option.isNone(name)) return { issue: "name" } as const;
  const referrers = decodeApiKeyReferrers(draft.referrers);
  if ("invalidReferrer" in referrers)
    return { issue: "referrers", invalidReferrer: referrers.invalidReferrer } as const;

  // Only the current catalog can be granted. Include empty projects when editing
  // so a user can explicitly revoke their last permission.
  const grant = new Map<string, string[]>(
    props.keyData ? Object.keys(props.permissions ?? {}).map((project) => [project, []]) : [],
  );
  for (const { project, action, id } of permissionOptions(props)) {
    if (draft.selected[id]) grant.set(project, [...(grant.get(project) ?? []), action]);
  }
  const fields = {
    name: name.value,
    enabled: draft.enabled,
    referrers: referrers.referrers,
    permissions: Object.fromEntries(grant),
  };
  return {
    write: props.keyData
      ? ApiKeyWrite.Edit({ keyId: props.keyData.id, fields })
      : ApiKeyWrite.Create({ fields }),
  } as const;
};

export const apiKeyFormOptions = {
  name: "ApiKeyForm",
  props: ApiKeyFormProps,
  model: ApiKeyFormModel,
  message: Message,
  events: Event,
  restore: false,
} as const;

type FormMessage = typeof Message.Type;
const update: (
  context: Component.Update<ApiKeyFormModel, FormMessage, Event, ApiKeyFormProps>,
  message: FormMessage,
) => ApiKeyFormModel | Component.Step<ApiKeyFormModel, FormMessage, Event, WriteManagedApiKey> =
  Component.define(apiKeyFormOptions).update({
    Name: ($, { value }) =>
      $.model.pending || $.model.completed
        ? $.model
        : $.evolve({ draft: { ...$.model.draft, name: value } }),
    Referrers: ($, { value }) =>
      $.model.pending || $.model.completed
        ? $.model
        : $.evolve({ draft: { ...$.model.draft, referrers: value } }),
    Enabled: ($, { value }) =>
      $.model.pending || $.model.completed || !$.props.keyData
        ? $.model
        : $.evolve({ draft: { ...$.model.draft, enabled: value } }),
    Permissions: ($, { ids, checked }) =>
      $.model.pending || $.model.completed
        ? $.model
        : $.evolve({
            draft: {
              ...$.model.draft,
              selected: {
                ...$.model.draft.selected,
                ...Object.fromEntries(ids.map((id) => [id, checked])),
              },
            },
          }),
    Submit: ($) => {
      if ($.model.pending || $.model.completed) return $.model;
      const submission = apiKeyFormSubmission($.props, $.model.draft);
      if ("issue" in submission)
        return $.evolve({
          issue: submission.issue,
          invalidReferrer: submission.invalidReferrer,
        });
      return $.evolve({ pending: true, issue: undefined, invalidReferrer: undefined })
        .emit(Event.FormPending({ pending: true }))
        .run(WriteManagedApiKey.make({ target: apiKeyTarget($.props), write: submission.write }));
    },
    Created: ($, { secret }) => {
      if (!$.model.pending || $.props.keyData) {
        Redacted.wipeUnsafe(secret);
        return $.model;
      }
      return $.evolve({ pending: false, completed: true }).emit(Event.Submit({ secret }));
    },
    Saved: ($) =>
      $.model.pending && $.props.keyData
        ? $.evolve({ pending: false, completed: true }).emit(Event.Submit({}))
        : $.model,
    Removed: ($) => $.model,
    WriteFailed: ($, { operation }) =>
      $.model.pending && operation !== "Delete"
        ? $.evolve({ pending: false, issue: operation === "Create" ? "create" : "edit" }).emit(
            Event.FormPending({ pending: false }),
          )
        : $.model,
  });

export const apiKeyFormBehaviours = {
  init: ({ props }: { props: ApiKeyFormProps }) => init(props),
  update,
};

export const apiKeyFormCopy = (props: ApiKeyFormProps) => {
  const { messages: m, feedback } = apiKeyCopy(props);
  return {
    name: m.user_api_key_name(),
    invalidName: feedback.invalidName,
    enabled: m.user_api_key_enabled(),
    referrers: m.user_api_key_referrers(),
    referrersPlaceholder: m.user_api_key_referrers_placeholder(),
    referrersDescription: m.user_api_key_referrers_description(),
    invalidReferrer: (referrer: string) => m.user_api_key_referrers_error({ referrer }),
    permissions: m.user_api_key_permissions(),
    permissionsDescription: m.user_api_key_permissions_description(),
    selectAll: m.user_api_key_permissions_select_all(),
    clearAll: m.user_api_key_permissions_clear_all(),
    createError: m.user_api_key_create_error(),
    editError: m.user_api_key_update_error(),
    submit: props.keyData ? feedback.save : m.user_api_key_create_title(),
  };
};
