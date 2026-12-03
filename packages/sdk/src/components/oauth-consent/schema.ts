import { Schema } from "effect";

export const ConsentSearch = Schema.Struct({
  client_id: Schema.NonEmptyString,
  sig: Schema.NonEmptyString,
  scope: Schema.optional(Schema.String),
}).annotate({ identifier: "OAuthConsentSearch" });

export const ConsentAuthorization = Schema.Redacted(Schema.String, {
  disallowJsonEncode: true,
}).annotate({ identifier: "OAuthConsentAuthorization" });

const text = Schema.optionalKey(Schema.String);
const ConsentCopy = Schema.Struct({
  title: text,
  description: text,
  descriptionWithEmail: text,
  requestedScopes: text,
  allow: text,
  deny: text,
  error: text,
  invalidRequest: text,
  organizationLabel: text,
  organizationPlaceholder: text,
  organizationUnavailable: text,
  organizationNotice: text,
  notice: text,
  permissions: Schema.optionalKey(
    Schema.Record(
      Schema.String,
      Schema.Struct({
        title: Schema.String,
        description: text,
      }),
    ),
  ),
}).annotate({ identifier: "OAuthConsentCopy" });

export type OAuthConsentCopy = typeof ConsentCopy.Type;
const ConsentClasses = Schema.Struct({
  permissions: text,
  permissionList: text,
  permission: text,
  permissionContent: text,
  permissionDescription: text,
  notice: text,
}).annotate({ identifier: "OAuthConsentClasses" });

export const OAuthConsentPropsSchema = Schema.Struct({
  authorization: Schema.optional(ConsentAuthorization),
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.Literals(["en", "fr"])),
  messages: Schema.optional(ConsentCopy),
  classes: Schema.optional(ConsentClasses),
}).annotate({ identifier: "OAuthConsentProps" });
export type OAuthConsentProps = typeof OAuthConsentPropsSchema.Type;

export const ConsentContextArgs = Schema.Struct({
  baseUrl: OAuthConsentPropsSchema.fields.baseUrl,
  clientId: Schema.String,
  organizationRequired: Schema.Boolean,
}).annotate({ identifier: "OAuthConsentContextArgs" });

export const ConsentContext = Schema.Struct({
  ...ConsentContextArgs.fields,
  clientName: Schema.String,
  email: Schema.optional(Schema.String),
  activeId: Schema.optional(Schema.String),
  organizations: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      name: Schema.String,
      slug: Schema.String,
      logo: Schema.optional(Schema.NullOr(Schema.String)),
      metadata: Schema.optional(Schema.Unknown),
    }),
  ),
}).annotate({ identifier: "OAuthConsentContext" });
