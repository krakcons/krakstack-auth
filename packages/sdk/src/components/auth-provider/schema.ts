import { Schema } from "effect";

export const AuthProviderProps = Schema.Struct({
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.Literals(["en", "fr"])),
  projectId: Schema.optional(Schema.NullOr(Schema.String)),
  clientId: Schema.optional(Schema.String),
  host: Schema.optional(Schema.String),
  rootHost: Schema.optional(Schema.String),
  enabled: Schema.optional(Schema.Boolean),
  loadSession: Schema.optional(Schema.Boolean),
  loadConfig: Schema.optional(Schema.Boolean),
  loadOrganizations: Schema.optional(Schema.Boolean),
  loadActiveOrganization: Schema.optional(Schema.Boolean),
  loadInvitations: Schema.optional(Schema.Boolean),
  organizationId: Schema.optional(Schema.String),
}).annotate({ identifier: "AuthProviderProps" });
