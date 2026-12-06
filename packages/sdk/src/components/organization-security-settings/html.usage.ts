import { OrganizationSecuritySettings } from "@krak-stack/auth/organization-security-settings/html";
import type { Html } from "effect/ui/html";

export const example = (h: Html.H<never>) =>
  OrganizationSecuritySettings(h, { props: {} });
