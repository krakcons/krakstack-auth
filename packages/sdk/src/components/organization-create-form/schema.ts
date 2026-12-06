import { Schema } from "effect";
import {
  organizationFormCommonProps,
  OrganizationFormPropsSchema,
} from "../organization-profile-form/schema.js";

export const OrganizationCreateFormPropsSchema = Schema.Struct({
  ...organizationFormCommonProps,
  activateOnCreate: OrganizationFormPropsSchema.fields.activateOnCreate,
}).annotate({ identifier: "OrganizationCreateFormProps" });
export type OrganizationCreateFormProps = typeof OrganizationCreateFormPropsSchema.Type;
