import type { ProjectAccessLabelCatalog } from "../../access.js";
import type {
  ProjectAccessMatrixMessages,
  ProjectAccessMatrixProps,
} from "./schema.js";

const messages = {
  en: {
    action: "Action",
    allowed: "Allowed",
    apiKeyPermissions: "API-key assignable permissions",
    denied: "Not allowed",
    organizationKey: "Organization key",
    resource: "Resource",
    rolePermissions: "Role grants",
    userKey: "User key",
  },
  fr: {
    action: "Action",
    allowed: "Autorisé",
    apiKeyPermissions: "Autorisations attribuables aux clés API",
    denied: "Non autorisé",
    organizationKey: "Clé d’organisation",
    resource: "Ressource",
    rolePermissions: "Droits des rôles",
    userKey: "Clé utilisateur",
  },
} satisfies Record<"en" | "fr", ProjectAccessMatrixMessages>;

const capitalizeFirst = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

export const projectAccessMatrix = <
  Action extends string,
  Role extends string,
>({
  access,
  labels,
  locale,
  messages: overrides,
}: ProjectAccessMatrixProps<Action, Role>) => {
  const text = {
    ...(locale?.toLowerCase().split("-")[0] === "fr"
      ? messages.fr
      : messages.en),
    ...overrides,
  };
  const roles: ProjectAccessLabelCatalog["roles"] = labels?.roles ?? {};
  const groups: ProjectAccessLabelCatalog["permissions"] =
    labels?.permissions ?? {};
  const rows = access.actions.map((permission) => {
    const separator = permission.indexOf(":");
    const resource =
      separator < 0 ? permission : permission.slice(0, separator);
    const action = separator < 0 ? permission : permission.slice(separator + 1);
    return {
      permission,
      resource,
      action,
      resourceLabel: groups[resource]?.label ?? capitalizeFirst(resource),
      actionLabel: groups[resource]?.actions[action] ?? capitalizeFirst(action),
    };
  });
  const table = (
    title: string,
    columns: ReadonlyArray<{
      id: string;
      label: string;
      permissions: ReadonlyArray<Action>;
    }>,
  ) => ({
    title,
    columns,
    rows: rows.map((row) => ({
      ...row,
      cells: columns.map(({ id, permissions }) => ({
        id,
        allowed: permissions.includes(row.permission),
      })),
    })),
  });
  return {
    text,
    tables: [
      table(
        text.rolePermissions,
        Object.entries(access.roles).map(([id, permissions]) => ({
          id,
          label: roles[id] ?? capitalizeFirst(id),
          permissions: permissions ?? [],
        })),
      ),
      table(text.apiKeyPermissions, [
        { id: "user", label: text.userKey, permissions: access.apiKeys.user },
        {
          id: "organization",
          label: text.organizationKey,
          permissions: access.apiKeys.organization,
        },
      ]),
    ],
  };
};
