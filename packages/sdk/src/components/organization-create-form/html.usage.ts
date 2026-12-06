import { OrganizationCreateForm } from "@krak-stack/auth/organization-create-form/html";
import type { Html } from "effect/ui/html";

export const example = (h: Html.H<never>) =>
  OrganizationCreateForm(h, {
    props: { activateOnCreate: true },
  });
