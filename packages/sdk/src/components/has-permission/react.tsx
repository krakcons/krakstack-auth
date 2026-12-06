import type { ReactNode } from "react";

import { usePermissions } from "../auth-provider/react.js";
import { hasPermission } from "@krak-stack/registry/access";
import type { HasPermissionProps } from "./schema.js";

export const useHasPermission = (permission: string) =>
  usePermissions().can(permission);

export const HasPermission = ({
  children,
  permission,
  permissions,
}: HasPermissionProps & {
  children: ReactNode;
}) =>
  permissions === undefined ? (
    <ProviderPermission permission={permission}>{children}</ProviderPermission>
  ) : hasPermission(permissions, permission) ? (
    <>{children}</>
  ) : null;

const ProviderPermission = ({
  children,
  permission,
}: HasPermissionProps & { children: ReactNode }) =>
  useHasPermission(permission) ? <>{children}</> : null;
