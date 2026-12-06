import { AdminUserBanForm, type AdminUserBanFormProps } from "@krak-stack/auth/admin-user-ban-form/react";

export const Example = ({ user, close, refresh }: {
  user: AdminUserBanFormProps["user"];
  close: () => void;
  refresh: () => void;
}) => <AdminUserBanForm
  user={user}
  action={user.banned ? "unban" : "ban"}
  onClose={close}
  onSaved={() => { refresh(); close(); }}
/>;
