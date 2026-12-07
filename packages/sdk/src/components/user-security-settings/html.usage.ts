import { UserSecuritySettings } from "@krak-stack/auth/user-security-settings/html";
import type { Html } from "effect/ui/html";

export const example = <Msg>(h: Html.H<Msg>) =>
  UserSecuritySettings(h, { props: {} });
