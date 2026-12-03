import { Schema } from "effect";

const messages = Schema.Struct({
  member_required_title: Schema.optional(Schema.String),
  member_required_org_description: Schema.optional(Schema.String),
  member_required_contact_description: Schema.optional(Schema.String),
  member_required_support_email: Schema.optional(Schema.String),
  member_required_signed_in_as: Schema.optional(Schema.String),
  member_required_switch_account: Schema.optional(Schema.String),
  member_required_switch_error: Schema.optional(Schema.String),
}).annotate({ identifier: "OrganizationAccessRequiredMessages" });

export const OrganizationAccessRequiredPropsSchema = Schema.Struct({
  organizationName: Schema.String,
  contactEmail: Schema.optional(Schema.String),
  signInHref: Schema.optional(Schema.String),
  messages: Schema.optional(messages),
}).annotate({ identifier: "OrganizationAccessRequiredProps" });

export type OrganizationAccessRequiredSharedProps =
  typeof OrganizationAccessRequiredPropsSchema.Type;
