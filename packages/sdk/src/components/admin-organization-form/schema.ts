import { Schema, Struct } from "effect";
import { AdminOrganization } from "../../admin/schema.js";

export const AdminOrganizationFormMessagesSchema = Schema.Struct({
  admin_organization_edit_description: Schema.String,
  field_name: Schema.String,
  form_submit: Schema.String,
  organization_create_description: Schema.String,
  organization_create_error: Schema.String,
  organization_create_title: Schema.String,
  organization_edit_title: Schema.String,
  organization_field_logo_url: Schema.String,
  organization_parent: Schema.String,
  organization_parent_description: Schema.String,
  organization_parent_empty: Schema.String,
  organization_parent_none: Schema.String,
  organization_parent_search: Schema.String,
  organization_slug: Schema.String,
  organization_slug_description: Schema.String,
  organization_update_error: Schema.String,
  close: Schema.String,
  removeLogo: Schema.String,
  invalidName: Schema.String,
  invalidSlug: Schema.String,
}).annotate({ identifier: "AdminOrganizationFormMessages" });

export type AdminOrganizationFormMessages = typeof AdminOrganizationFormMessagesSchema.Type;

export const AdminOrganizationFormPropsSchema = Schema.Struct({
  organization: Schema.optional(AdminOrganization),
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
  messages: Schema.optional(
    AdminOrganizationFormMessagesSchema.mapFields(Struct.map(Schema.optional)),
  ),
}).annotate({ identifier: "AdminOrganizationFormProps" });

export type AdminOrganizationFormProps = typeof AdminOrganizationFormPropsSchema.Type;

export const OrganizationFormInputs = Schema.Struct({
  name: Schema.String,
  slug: Schema.String,
  logo: Schema.UndefinedOr(Schema.NullOr(Schema.Union([Schema.String, Schema.File]))),
  parentId: Schema.String,
}).annotate({ identifier: "AdminOrganizationFormInputs" });

export type OrganizationFormInputs = typeof OrganizationFormInputs.Type;

export const OrganizationLogoFile = Schema.Redacted(Schema.File, {
  disallowJsonEncode: true,
});

export const OrganizationFormModel = Schema.Struct({
  parentId: Schema.String,
  parentOpen: Schema.Boolean,
  parentSearch: Schema.String,
  logoFile: Schema.optional(OrganizationLogoFile),
  logoRemoved: Schema.Boolean,
  logoInputKey: Schema.Finite,
  pending: Schema.Boolean,
  issue: Schema.optional(Schema.Literals(["invalidName", "invalidSlug", "saveFailed"])),
}).annotate({ identifier: "AdminOrganizationFormModel" });
