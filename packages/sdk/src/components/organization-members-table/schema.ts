import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { OrganizationSwitcherPropsSchema } from "../organization-switcher/schema.js";

export const OrganizationMembersTablePropsSchema = Schema.Struct({
  organizationId: Schema.optional(Schema.NonEmptyString),
  organizationSlug: Schema.optional(Schema.String),
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
  messages: OrganizationSwitcherPropsSchema.fields.messages,
  currentUserId: Schema.optional(Schema.String),
  canManageMembers: Schema.optional(Schema.Boolean),
  pending: Schema.optional(Schema.Boolean),
}).annotate({ identifier: "OrganizationMembersTableProps" });

export type OrganizationMembersTableProps =
  typeof OrganizationMembersTablePropsSchema.Type;

export const ScopedMembersTableProps =
  OrganizationMembersTablePropsSchema.mapFields((fields) => ({
    ...fields,
    organizationId: Schema.NonEmptyString,
    organizationSlug: Schema.String,
  })).annotate({ identifier: "ScopedOrganizationMembersTableProps" });
export type ScopedMembersTableProps = typeof ScopedMembersTableProps.Type;

const memberAction = { organizationId: Schema.String, memberId: Schema.String };
export const OrganizationMembersTableEvent = UiSchema.TaggedEnum({
  EditRoles: memberAction,
  Leave: memberAction,
  Remove: memberAction,
}).annotate({ identifier: "OrganizationMembersTableEvent" });

export const OrganizationMembersTableMessage = UiSchema.TaggedEnum({
  ActionRequested: { event: OrganizationMembersTableEvent },
  Refresh: {},
}).annotate({ identifier: "OrganizationMembersTableMessage" });
