import { HasPermission } from "@krak-stack/auth/has-permission/react";
import type { ReactNode } from "react";

export const PublishControl = ({
  children,
  permissions,
}: {
  children: ReactNode;
  permissions: readonly string[];
}) => (
  <HasPermission permission="report:publish" permissions={permissions}>
    {children}
  </HasPermission>
);
