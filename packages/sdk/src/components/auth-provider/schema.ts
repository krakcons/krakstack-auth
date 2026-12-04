import { Schema } from "effect";

const PermissionGrant = Schema.Record(Schema.String, Schema.Array(Schema.String));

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

export const AuthProviderHtmlProps = Schema.Struct({
  ...AuthProviderProps.fields,
  access: Schema.optional(
    Schema.Struct({
      apiKeyPermissions: Schema.Struct({
        user: PermissionGrant,
        organization: PermissionGrant,
      }),
    }),
  ),
}).annotate({ identifier: "AuthProviderHtmlProps" });

export const AuthRequiredPropsSchema = Schema.Struct({}).annotate({
  identifier: "AuthRequiredProps",
});
