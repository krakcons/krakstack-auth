import { OrganizationProfileForm } from "@krak-stack/auth/organization-profile-form/html";
import type { Html } from "effect/ui/html";

export const example = (h: Html.H<never>) =>
  OrganizationProfileForm(h, {
    props: {},
  });
