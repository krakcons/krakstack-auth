import { Schema } from "effect";
import { OrganizationSwitcherPropsSchema } from "../organization-switcher/schema.js";

export const OrganizationInvitationsTablePropsSchema = Schema.Struct({
  organizationId: Schema.optional(Schema.NonEmptyString),
  organizationSlug: Schema.optional(Schema.String),
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
  canManageMembers: Schema.optional(Schema.Boolean),
  messages: OrganizationSwitcherPropsSchema.fields.messages,
  pending: Schema.optional(Schema.Boolean),
}).annotate({ identifier: "OrganizationInvitationsTableProps" });

export type OrganizationInvitationsTableProps =
  typeof OrganizationInvitationsTablePropsSchema.Type;

export const ScopedInvitationsTableProps = Schema.Struct({
  ...OrganizationInvitationsTablePropsSchema.fields,
  organizationId: Schema.NonEmptyString,
  organizationSlug: Schema.String,
  canManageMembers: Schema.Boolean,
}).annotate({ identifier: "ScopedOrganizationInvitationsTableProps" });
export type ScopedInvitationsTableProps =
  typeof ScopedInvitationsTableProps.Type;
