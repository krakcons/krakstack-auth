import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { AuthApiKey } from "../../auth/schema.js";
import { ExtraApiKeyPermissions } from "../../extra/schema.js";

export const ApiKeyScope = Schema.Literals(["user", "organization"]);
const Permissions = ExtraApiKeyPermissions;
const key = AuthApiKey.fields;
export const ApiKeySummary = Schema.Struct({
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
}).annotate({ identifier: "ManagedApiKeySummary" });
export const ApiKeyTarget = Schema.Struct({
  scope: ApiKeyScope,
  ownerId: Schema.NonEmptyString,
  baseUrl: Schema.optional(Schema.String),
}).annotate({ identifier: "ApiKeyTarget" });

export const ApiKeyPanelProps = Schema.Struct({
  ...ApiKeyTarget.fields,
  organizationName: Schema.optional(Schema.String),
  organizationSlug: Schema.optional(Schema.String),
  dialogHeaderIds: Schema.optional(
    Schema.Struct({
      title: Schema.String,
      description: Schema.String,
    }).annotate({
      identifier: "ApiKeyDialogHeaderIds",
    }),
  ),
  locale: Schema.optional(Schema.String),
  permissions: Schema.optional(Permissions),
  permissionLabels: Schema.optional(
    Schema.Struct({
      permissions: Schema.Record(
        Schema.String,
        Schema.Struct({
          label: Schema.String,
          actions: Schema.Record(Schema.String, Schema.String),
        }),
      ),
    }),
  ),
  messages: Schema.optional(
    Schema.Record(Schema.String, Schema.UndefinedOr(Schema.String)),
  ),
}).annotate({ identifier: "ApiKeyPanelProps" });
export type ApiKeyPanelProps = typeof ApiKeyPanelProps.Type;

export const ApiKeySecret = Schema.Redacted(Schema.NonEmptyString, {
  disallowJsonEncode: true,
});
const Draft = Schema.Struct({
  name: Schema.String,
  referrers: Schema.String,
  enabled: Schema.Boolean,
  selected: Schema.Record(Schema.String, Schema.Boolean),
});
export type Draft = typeof Draft.Type;
export const ApiKeyWriteFields = Schema.Struct({
  name: Schema.NonEmptyString,
  enabled: Schema.Boolean,
  referrers: Schema.Array(Schema.String),
  permissions: Permissions,
}).annotate({ identifier: "ApiKeyWriteFields" });
export const ApiKeyWrite = UiSchema.TaggedEnum({
  Create: { fields: ApiKeyWriteFields },
  Edit: { keyId: Schema.NonEmptyString, fields: ApiKeyWriteFields },
  Delete: { keyId: Schema.NonEmptyString },
}).annotate({ identifier: "ApiKeyWrite" });

export const ApiKeyPanelMessage = UiSchema.TaggedEnum({
  Create: {},
  Edit: { row: ApiKeySummary },
  Delete: { keyId: Schema.NonEmptyString },
  Back: {},
  Name: { value: Schema.String },
  Referrers: { value: Schema.String },
  Enabled: { value: Schema.Boolean },
  Permission: { id: Schema.String, value: Schema.Boolean },
  All: { value: Schema.Boolean },
  Group: { id: Schema.String, open: Schema.Boolean },
  Submit: {},
  Created: { secret: ApiKeySecret },
  Saved: {},
  Removed: {},
  WriteFailed: { operation: Schema.Literals(["Create", "Edit", "Delete"]) },
}).annotate({ identifier: "ApiKeyPanelMessage" });

export const ApiKeyPanelModel = Schema.Struct({
  screen: Schema.Literals(["list", "create", "edit", "created"]),
  draft: Draft,
  editing: Schema.optional(Schema.String),
  groups: Schema.Array(Schema.String),
  secret: Schema.optional(ApiKeySecret),
  pending: Schema.Boolean,
  feedback: Schema.optional(Schema.Literals(["saved", "removed"])),
  issue: Schema.optional(
    Schema.Literals(["name", "referrers", "create", "edit", "delete"]),
  ),
  invalidReferrer: Schema.optional(Schema.String),
}).annotate({ identifier: "ApiKeyPanelModel" });
export type ApiKeyPanelModel = typeof ApiKeyPanelModel.Type;
