import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { OrganizationSsoConnection } from "../../auth/schema.js";

export const OrganizationSecuritySettingsPropsSchema = Schema.Struct({
  organizationId: Schema.optional(Schema.NonEmptyString),
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
  messages: Schema.optional(Schema.Record(Schema.String, Schema.String)),
}).annotate({ identifier: "OrganizationSecuritySettingsProps" });
export type OrganizationSecuritySettingsProps =
  typeof OrganizationSecuritySettingsPropsSchema.Type;

export const ScopedSsoSettingsPropsSchema = Schema.Struct({
  ...OrganizationSecuritySettingsPropsSchema.fields,
  organizationId: Schema.NonEmptyString,
}).annotate({ identifier: "ScopedSsoSettingsProps" });
export type ScopedSsoSettingsProps = typeof ScopedSsoSettingsPropsSchema.Type;

export const OrganizationSsoFormInput = Schema.Struct({
  issuer: Schema.Trim.check(Schema.isNonEmpty()),
  domain: Schema.Trim.check(Schema.isNonEmpty()),
  clientId: Schema.Trim.check(Schema.isNonEmpty()),
  clientSecret: Schema.optional(Schema.String),
}).annotate({ identifier: "OrganizationSsoFormInput" });

export const SsoOperation = UiSchema.TaggedEnum({
  Save: {
    fields: Schema.Redacted(OrganizationSsoFormInput, {
      disallowJsonEncode: true,
    }),
  },
  Verify: {},
  Enable: { enabled: Schema.Boolean },
  Remove: {},
}).annotate({ identifier: "OrganizationSsoOperation" });

export const SsoSection = Schema.Literals([
  "connection",
  "callback",
  "verification",
]).annotate({ identifier: "OrganizationSsoSection" });

export const Message = UiSchema.TaggedEnum({
  Loaded: { connection: Schema.NullOr(OrganizationSsoConnection) },
  LoadFailed: {},
  Requested: { operation: SsoOperation },
  Completed: { connection: Schema.NullOr(OrganizationSsoConnection) },
  Failed: {},
  Invalid: {},
  ConfirmRemoval: { open: Schema.Boolean },
  SectionToggled: { section: SsoSection, open: Schema.Boolean },
}).annotate({ identifier: "OrganizationSecuritySettingsMessage" });

export const Model = Schema.Struct({
  connection: Schema.optional(Schema.NullOr(OrganizationSsoConnection)),
  loadFailed: Schema.Boolean,
  pending: Schema.optional(
    Schema.Literals(["Save", "Verify", "Enable", "Remove"]),
  ),
  optimisticEnabled: Schema.optional(Schema.Boolean),
  failed: Schema.Boolean,
  confirmingRemoval: Schema.Boolean,
  sections: Schema.Record(SsoSection, Schema.optionalKey(Schema.Boolean)),
  version: Schema.Number,
}).annotate({ identifier: "OrganizationSecuritySettingsModel" });
