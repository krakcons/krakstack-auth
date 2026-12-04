import { OrganizationSwitcher } from "@krak-stack/auth/organization-switcher/html";
import type { Html } from "effect/ui/html";

// Render inside an Effect UI HTML view.
export const Example = <Msg>(h: Html.H<Msg>) =>
  OrganizationSwitcher(h, { props: {} });
