import {
  OrganizationForm,
  type OrganizationFormCallbacks,
} from "../organization-profile-form/react.js";
import type { OrganizationCreateFormProps } from "./schema.js";

export type { OrganizationCreateFormProps } from "./schema.js";

export const OrganizationCreateForm = (
  props: OrganizationCreateFormProps & OrganizationFormCallbacks,
) => <OrganizationForm {...props} />;
