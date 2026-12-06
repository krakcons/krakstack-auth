import { Schema, Struct } from "effect";
import { organizationRoles } from "../../roles.js";
import { EmailAddress } from "../../schema.js";

const Messages = Schema.Struct({
  organization_invite_member_title: Schema.String,
  organization_invite_error: Schema.String,
  organization_member_email: Schema.String,
  organization_member_role: Schema.String,
  organization_role_owner: Schema.String,
  organization_role_admin: Schema.String,
  organization_role_member: Schema.String,
  organization_role_support: Schema.String,
  invalidEmail: Schema.String,
  sent: Schema.String,
}).annotate({ identifier: "OrganizationMemberInviteMessages" });

export const OrganizationMemberInviteFormPropsSchema = Schema.Struct({
  organizationId: Schema.optional(Schema.NonEmptyString),
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
  messages: Schema.optional(Messages.mapFields(Struct.map(Schema.optional))),
}).annotate({ identifier: "OrganizationMemberInviteFormProps" });

export type OrganizationMemberInviteFormProps =
  typeof OrganizationMemberInviteFormPropsSchema.Type;

export const ScopedInviteProps =
  OrganizationMemberInviteFormPropsSchema.mapFields((fields) => ({
    ...fields,
    organizationId: Schema.NonEmptyString,
  })).annotate({ identifier: "ScopedOrganizationMemberInviteFormProps" });
export type ScopedInviteProps = typeof ScopedInviteProps.Type;

export const InvitationRole = Schema.Literals(organizationRoles).annotate({
  identifier: "OrganizationInvitationRole",
});

export const InvitationEmail = Schema.Trim.pipe(Schema.decodeTo(EmailAddress));

export const InviteEmailDraft = Schema.Redacted(Schema.String, {
  disallowJsonEncode: true,
});
