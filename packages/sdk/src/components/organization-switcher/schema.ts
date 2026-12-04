import { Schema } from "effect";
import { organizationRoles } from "../../roles.js";
import {
  OrganizationAddress,
  OrganizationEmail,
  OrganizationPhone,
  OrganizationSocial,
  OrganizationWebsite,
} from "../../schema.js";

export const OrganizationSwitcherDialogSchema = Schema.Literals([
  "create",
  "manage",
  "members",
  "apiKeys",
  "invitations",
  "security",
]).annotate({ identifier: "OrganizationSwitcherDialog" });
export type OrganizationSwitcherDialog =
  typeof OrganizationSwitcherDialogSchema.Type;

export const OrganizationSwitcherFeaturesSchema = Schema.Struct({
  organizationSwitching: Schema.optionalKey(Schema.Boolean),
  organizationCreation: Schema.optionalKey(Schema.Boolean),
  userInvitations: Schema.optionalKey(Schema.Boolean),
}).annotate({ identifier: "OrganizationSwitcherFeatures" });
export type OrganizationSwitcherFeatures =
  typeof OrganizationSwitcherFeaturesSchema.Type;

export const OrganizationSummarySchema = Schema.Struct({
  id: Schema.mutableKey(Schema.String),
  name: Schema.mutableKey(Schema.String),
  slug: Schema.mutableKey(Schema.String),
  metadata: Schema.mutableKey(Schema.optional(Schema.Unknown)),
  userId: Schema.mutableKey(Schema.optional(Schema.NullOr(Schema.String))),
  parentId: Schema.mutableKey(Schema.optional(Schema.NullOr(Schema.String))),
}).annotate({ identifier: "OrganizationSwitcherSummary" });
export type OrganizationSummary = typeof OrganizationSummarySchema.Type;

export const OrganizationSwitcherPropsSchema = Schema.Struct({
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
  variant: Schema.optional(
    Schema.NullOr(
      Schema.Literals([
        "default",
        "outline",
        "secondary",
        "ghost",
        "destructive",
        "link",
      ]),
    ),
  ),
  size: Schema.optional(
    Schema.NullOr(
      Schema.Literals([
        "default",
        "xs",
        "sm",
        "lg",
        "icon",
        "icon-xs",
        "icon-sm",
        "icon-lg",
      ]),
    ),
  ),
  side: Schema.optionalKey(
    Schema.Literals([
      "bottom",
      "top",
      "left",
      "right",
      "inline-start",
      "inline-end",
    ]),
  ),
  className: Schema.optionalKey(Schema.String),
  defaultDialog: Schema.optionalKey(
    Schema.NullOr(OrganizationSwitcherDialogSchema),
  ),
  features: Schema.optionalKey(OrganizationSwitcherFeaturesSchema),
  hideTrigger: Schema.optionalKey(Schema.Boolean),
  allowedOrganizationIds: Schema.optionalKey(Schema.Array(Schema.String)),
  messages: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
  dialog: Schema.optional(Schema.NullOr(OrganizationSwitcherDialogSchema)),
  apiKeyPermissions: Schema.optionalKey(
    Schema.Record(Schema.String, Schema.Array(Schema.String)),
  ),
}).annotate({ identifier: "OrganizationSwitcherProps" });
export type OrganizationSwitcherProps =
  typeof OrganizationSwitcherPropsSchema.Type;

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

export const OrganizationMemberRoles = Schema.Array(
  Schema.Literals(organizationRoles),
)
  .check(Schema.isMinLength(1))
  .annotate({ identifier: "SelectedOrganizationRoles" });

export const OrganizationProfileImageField = Schema.Literals([
  "enLogo",
  "enIcon",
  "frLogo",
  "frIcon",
]).annotate({ identifier: "OrganizationProfileImageField" });

export const OrganizationProfileImageFile = Schema.Redacted(
  Schema.instanceOf(File),
  { disallowJsonEncode: true },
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
