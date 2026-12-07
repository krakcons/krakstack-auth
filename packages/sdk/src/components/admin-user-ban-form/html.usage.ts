import { AdminUserBanForm, type AdminUserBanFormProps } from "@krak-stack/auth/admin-user-ban-form/html";
import type { Html } from "effect/ui/html";

export const example = <Msg>(
  h: Html.H<Msg>,
  user: AdminUserBanFormProps["user"],
  refresh: () => Msg,
) => AdminUserBanForm(h, {
  props: { user, action: user.banned ? "unban" : "ban" },
  onEmit: { Submit: refresh },
});
