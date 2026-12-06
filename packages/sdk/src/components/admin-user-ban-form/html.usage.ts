import { AdminUserBanForm, type AdminUserBanFormProps } from "@krak-stack/auth/admin-user-ban-form/html";
import type { Html } from "effect/ui/html";

export const example = <Msg>(
  h: Html.H<Msg>,
  user: AdminUserBanFormProps["user"],
  close: () => Msg,
  refreshAndClose: () => Msg,
) => AdminUserBanForm(h, {
  props: { user, action: user.banned ? "unban" : "ban" },
  onEmit: { Closed: close, Saved: refreshAndClose },
});
