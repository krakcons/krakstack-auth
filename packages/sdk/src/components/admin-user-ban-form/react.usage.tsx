import { AdminUserBanForm, type AdminUserBanFormProps } from "@krak-stack/auth/admin-user-ban-form/react";

export const Example = ({ user, refresh }: {
  user: AdminUserBanFormProps["user"];
  refresh: () => void;
}) => <AdminUserBanForm
  user={user}
  action={user.banned ? "unban" : "ban"}
  onSubmit={refresh}
/>;
