import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { ApiKeyPanelProps, ApiKeySecret, ApiKeySummary } from "../api-key-management/schema.js";

export const ApiKeyFormProps = Schema.Struct({
  ...ApiKeyPanelProps.fields,
  /** When omitted, the form creates a key. */
  keyData: Schema.optional(ApiKeySummary),
}).annotate({ identifier: "ApiKeyFormProps" });
export type ApiKeyFormProps = typeof ApiKeyFormProps.Type;

export const ApiKeyFormName = Schema.Trim.check(Schema.isNonEmpty()).annotate({
  identifier: "ApiKeyFormName",
});

const Draft = Schema.Struct({
  name: Schema.String,
  referrers: Schema.String,
  enabled: Schema.Boolean,
  selected: Schema.Record(Schema.String, Schema.Boolean),
}).annotate({ identifier: "ApiKeyDraft" });
export type Draft = typeof Draft.Type;

export const ApiKeyFormModel = Schema.Struct({
  draft: Draft,
  pending: Schema.Boolean,
  completed: Schema.Boolean,
  issue: Schema.optional(Schema.Literals(["name", "referrers", "create", "edit"])),
  invalidReferrer: Schema.optional(Schema.String),
}).annotate({ identifier: "ApiKeyFormModel" });
export type ApiKeyFormModel = typeof ApiKeyFormModel.Type;

export const ApiKeyFormEvent = UiSchema.TaggedEnum({
  FormPending: { pending: Schema.Boolean },
  Submit: { secret: Schema.optionalKey(ApiKeySecret) },
}).annotate({ identifier: "ApiKeyFormEvent" });
export type ApiKeyFormEvent = typeof ApiKeyFormEvent.Type;

export const ApiKeyFormMessage = UiSchema.TaggedEnum({
  Name: { value: Schema.String },
  Referrers: { value: Schema.String },
  Enabled: { value: Schema.Boolean },
  Permissions: { ids: Schema.Array(Schema.String), checked: Schema.Boolean },
  Submit: {},
  Created: { secret: ApiKeySecret },
  Saved: {},
  Removed: {},
  WriteFailed: { operation: Schema.Literals(["Create", "Edit", "Delete"]) },
}).annotate({ identifier: "ApiKeyFormMessage" });
