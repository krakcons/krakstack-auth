import {
  PermissionsInput,
  type PermissionsInputGroup,
  type PermissionsInputProps,
} from "@krak-stack/registry/permissions-input/react";
import type { ProjectAccessLabelCatalog } from "../access.js";

export const ApiKeyPermissions = ({
  permissions,
  labels,
  onChange,
  onChangeAll,
  idPrefix,
  ...props
}: Omit<PermissionsInputProps, "groups"> & {
  idPrefix: string;
  permissions: Readonly<Record<string, readonly string[]>>;
  labels?: ProjectAccessLabelCatalog | undefined;
  onChange: (id: string, checked: boolean) => void;
  onChangeAll: (ids: readonly string[], checked: boolean) => void;
}) => {
  const groups = new Map<string, PermissionsInputGroup>();
  for (const [project, actions] of Object.entries(permissions)) {
    for (const action of new Set(actions)) {
      const separator = action.indexOf(":");
      const resource = separator === -1 ? project : action.slice(0, separator);
      const label = separator === -1 ? action : action.slice(separator + 1);
      const catalog = labels?.permissions[resource];
      const group = groups.get(resource);
      groups.set(resource, {
        id: resource,
        label: catalog?.label ?? resource,
        options: [
          ...(group?.options ?? []),
          {
            id: `${project}:${action}`,
            label: catalog?.actions[label] ?? label,
          },
        ],
      });
    }
  }
  return (
    <PermissionsInput
      key={idPrefix}
      {...props}
      groups={[...groups.values()]}
      onChange={({ ids, checked }) => {
        if (ids.length === 1 && ids[0] !== undefined) onChange(ids[0], checked);
        else onChangeAll(ids, checked);
      }}
    />
  );
};
