import { Schema } from "effect";
export {
  OrganizationSummarySchema,
  type OrganizationSummary,
} from "../organization-profile-form/schema.js";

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
export const InvitationOrganizationProfile = Schema.Struct({
  displayName: Schema.String,
  image: Schema.NullOr(Schema.String),
}).annotate({ identifier: "InvitationOrganizationProfile" });
