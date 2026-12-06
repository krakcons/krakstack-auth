import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import {
  ApiKeyPanelProps,
  ApiKeySummary,
} from "../api-key-management/schema.js";

export const ApiKeysTableProps = Schema.Struct({
  ...ApiKeyPanelProps.fields,
  canEdit: Schema.optional(Schema.Boolean),
  canDelete: Schema.optional(Schema.Boolean),
  pending: Schema.optional(Schema.Boolean),
}).annotate({ identifier: "ApiKeysTableProps" });
export type ApiKeysTableProps = typeof ApiKeysTableProps.Type;

export const ApiKeysTableEvent = UiSchema.TaggedEnum({
  Edit: { row: ApiKeySummary },
  Delete: { keyId: Schema.NonEmptyString },
}).annotate({ identifier: "ApiKeysTableEvent" });
export type ApiKeysTableEvent = typeof ApiKeysTableEvent.Type;

export const ApiKeysTableMessage = UiSchema.TaggedEnum({
  Refresh: {},
  Requested: { event: ApiKeysTableEvent },
}).annotate({ identifier: "ApiKeysTableMessage" });
