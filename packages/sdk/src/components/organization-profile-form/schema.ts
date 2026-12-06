import { Schema } from "effect";
import {
  OrganizationAddress,
  OrganizationEmail,
  OrganizationPhone,
  OrganizationSocial,
  OrganizationWebsite,
} from "../../schema.js";

export const OrganizationSummarySchema = Schema.Struct({
  id: Schema.mutableKey(Schema.String),
  name: Schema.mutableKey(Schema.String),
  slug: Schema.mutableKey(Schema.String),
  metadata: Schema.mutableKey(Schema.optional(Schema.Unknown)),
  userId: Schema.mutableKey(Schema.optional(Schema.NullOr(Schema.String))),
  parentId: Schema.mutableKey(Schema.optional(Schema.NullOr(Schema.String))),
}).annotate({ identifier: "OrganizationSwitcherSummary" });
export type OrganizationSummary = typeof OrganizationSummarySchema.Type;

export const OrganizationProfileInput = Schema.Struct({
  enName: Schema.String,
  frName: Schema.String,
  slug: Schema.String,
  emails: Schema.optionalKey(Schema.Array(OrganizationEmail)),
  phones: Schema.optionalKey(Schema.Array(OrganizationPhone)),
  websites: Schema.optionalKey(Schema.Array(OrganizationWebsite)),
  socials: Schema.optionalKey(Schema.Array(OrganizationSocial)),
  addresses: Schema.optionalKey(Schema.Array(OrganizationAddress)),
}).annotate({ identifier: "OrganizationSwitcherProfileInput" });

export const OrganizationProfileImageField = Schema.Literals([
  "enLogo",
  "enIcon",
  "frLogo",
  "frIcon",
]).annotate({ identifier: "OrganizationProfileImageField" });

export const OrganizationProfileImageFile = Schema.Redacted(
  Schema.instanceOf(File),
  {
    disallowJsonEncode: true,
  },
).annotate({ identifier: "OrganizationProfileImageFile" });

export const OrganizationProfileImageDraft = Schema.Record(
  OrganizationProfileImageField,
  Schema.optionalKey(Schema.NullOr(OrganizationProfileImageFile)),
).annotate({ identifier: "OrganizationProfileImageDraft" });

export const OrganizationContactGroup = Schema.Literals([
  "emails",
  "phones",
  "websites",
  "socials",
  "addresses",
]).annotate({ identifier: "OrganizationContactGroup" });

export const OrganizationFormLocale = Schema.Literals(["en", "fr"]).annotate({
  identifier: "OrganizationFormLocale",
});

export const organizationFormCommonProps = {
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
  messages: Schema.optional(Schema.Record(Schema.String, Schema.String)),
};

export const OrganizationFormPropsSchema = Schema.Struct({
  ...organizationFormCommonProps,
  organization: Schema.optional(OrganizationSummarySchema),
  activateOnCreate: Schema.optionalKey(Schema.Boolean),
}).annotate({ identifier: "OrganizationFormProps" });
export type OrganizationFormProps = typeof OrganizationFormPropsSchema.Type;

export const OrganizationProfileFormPropsSchema = Schema.Struct({
  ...organizationFormCommonProps,
  organization: Schema.optional(OrganizationSummarySchema),
}).annotate({ identifier: "OrganizationProfileFormProps" });
export type OrganizationProfileFormProps =
  typeof OrganizationProfileFormPropsSchema.Type;

export const OrganizationFormFields = Schema.Redacted(
  Schema.Record(Schema.String, Schema.String),
  {
    disallowJsonEncode: true,
  },
).annotate({ identifier: "OrganizationFormFields" });

export const OrganizationFormSaveFields = Schema.Redacted(
  Schema.Struct({
    organizationId: Schema.optional(Schema.String),
    name: Schema.String,
    slug: Schema.String,
    metadata: Schema.Record(Schema.String, Schema.Json),
    images: Schema.optional(OrganizationProfileImageDraft),
  }),
  { disallowJsonEncode: true },
).annotate({ identifier: "OrganizationFormSaveFields" });
