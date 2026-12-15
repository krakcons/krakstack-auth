import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Query } from "@krak-stack/registry/query";
import { AdminListQuery, AdminOrganization } from "../../admin/schema.js";

const messageKeys = Schema.Literals([
  "admin_column_created",
  "admin_column_id",
  "admin_column_members",
  "admin_column_organization",
  "admin_column_projects",
  "organization_action_delete",
  "organization_action_edit",
  "organization_delete_cancel",
  "organization_delete_confirm",
  "organization_delete_description",
  "organization_delete_error",
  "organization_delete_title",
  "organization_fetch_error",
  "organization_impersonate_member",
  "organization_impersonate_member_as_organization",
  "organization_impersonate_member_as_organization_error",
  "organization_impersonate_member_error",
  "organization_role_admin",
  "organization_role_member",
  "organization_role_owner",
  "organization_role_support",
  "organization_type",
  "organization_type_personal",
  "organization_type_standard",
]);
export const AdminOrganizationsMessageOverrides = Schema.Record(
  messageKeys,
  Schema.optionalKey(Schema.String),
).annotate({ identifier: "AdminOrganizationsMessageOverrides" });
export type AdminOrganizationsMessageOverrides =
  typeof AdminOrganizationsMessageOverrides.Type;

export const AdminOrganizationsTablePropsSchema = Schema.Struct({
  className: Schema.optional(Schema.String),
  messages: Schema.optional(AdminOrganizationsMessageOverrides),
  reloadKey: Schema.optionalKey(Schema.Finite),
  search: Schema.optionalKey(Query),
}).annotate({ identifier: "AdminOrganizationsTableProps" });
export type AdminOrganizationsTableProps =
  typeof AdminOrganizationsTablePropsSchema.Type;

export const AdminOrganizationsModelProps = Schema.Struct({
  ...AdminOrganizationsTablePropsSchema.fields,
  baseUrl: Schema.optional(Schema.String),
  actorUserId: Schema.optional(Schema.String),
  projectId: Schema.optional(Schema.NullOr(Schema.String)),
  locale: Schema.optional(Schema.Literals(["en", "fr"])),
}).annotate({ identifier: "AdminOrganizationsModelProps" });

export const AdminOrganizationsFamilyKey = Schema.fromJsonString(
  Schema.Struct({
    baseUrl: Schema.optional(Schema.String),
    query: AdminListQuery,
    reloadKey: Schema.Finite,
    refreshKey: Schema.Finite,
  }),
).annotate({ identifier: "AdminOrganizationsFamilyKey" });

export const OrganizationMemberAction = Schema.Literals([
  "impersonate",
  "impersonate-as-organization",
]).annotate({ identifier: "OrganizationMemberAction" });

export const AdminOrganizationsModel = Schema.Struct({
  search: Query,
  refreshKey: Schema.Finite,
  editing: Schema.optional(AdminOrganization),
  deleting: Schema.optional(AdminOrganization),
  deletePending: Schema.Boolean,
  deleteError: Schema.optional(Schema.String),
  impersonationPending: Schema.Boolean,
  impersonationErrors: Schema.Array(OrganizationMemberAction),
}).annotate({ identifier: "AdminOrganizationsModel" });

export const AdminOrganizationsMessage = UiSchema.TaggedEnum({
  SearchChanged: { search: Query },
  Refreshed: {},
  EditRequested: { organization: AdminOrganization },
  EditClosed: {},
  EditSaved: {},
  DeleteRequested: { organization: AdminOrganization },
  DeleteClosed: {},
  DeleteConfirmed: {},
  DeleteFinished: {
    success: Schema.Boolean,
    error: Schema.optional(Schema.String),
  },
  MemberActionRequested: {
    action: OrganizationMemberAction,
    organizationId: Schema.String,
    memberId: Schema.String,
  },
  ImpersonationFinished: {
    action: OrganizationMemberAction,
    success: Schema.Boolean,
  },
}).annotate({ identifier: "AdminOrganizationsMessage" });

export const AdminOrganizationsEvent = UiSchema.TaggedEnum({
  SearchChanged: { search: Query },
}).annotate({ identifier: "AdminOrganizationsEvent" });
