import { UserSecuritySettings } from "@krak-stack/auth/user-security-settings/react";

export const Example = ({ close }: { close: () => void }) =>
  <UserSecuritySettings onClose={close} />;
