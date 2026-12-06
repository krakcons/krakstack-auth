import { Schema, Struct } from "effect";
import { organizationRoles } from "../../roles.js";

const Messages = Schema.Struct({
  organization_back: Schema.String,
  organization_member_role: Schema.String,
  organization_member_role_error: Schema.String,
  organization_member_role_save: Schema.String,
  organization_role_owner: Schema.String,
  organization_role_admin: Schema.String,
  organization_role_support: Schema.String,
  organization_role_member: Schema.String,
}).annotate({ identifier: "OrganizationMemberRoleEditorMessages" });

export const OrganizationMemberRoleFormPropsSchema = Schema.Struct({
  organizationId: Schema.optional(Schema.NonEmptyString),
  memberId: Schema.NonEmptyString,
  role: Schema.String,
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
  messages: Schema.optional(Messages.mapFields(Struct.map(Schema.optional))),
  showBack: Schema.optional(Schema.Boolean),
}).annotate({ identifier: "OrganizationMemberRoleFormProps" });

export type OrganizationMemberRoleFormProps =
  typeof OrganizationMemberRoleFormPropsSchema.Type;

export const ScopedRoleProps = OrganizationMemberRoleFormPropsSchema.mapFields(
  (fields) => ({ ...fields, organizationId: Schema.NonEmptyString }),
).annotate({ identifier: "ScopedOrganizationMemberRoleFormProps" });
export type ScopedRoleProps = typeof ScopedRoleProps.Type;

export const OrganizationMemberRoleSelection = Schema.Array(
  Schema.Literals(organizationRoles),
).annotate({ identifier: "OrganizationMemberRoleSelection" });

export const OrganizationMemberRoles = OrganizationMemberRoleSelection.check(
  Schema.isMinLength(1),
).annotate({ identifier: "SelectedOrganizationRoles" });

export const MemberRoleFailure = Schema.Struct({
  message: Schema.optionalKey(Schema.String),
}).annotate({ identifier: "OrganizationMemberRoleFailure" });
