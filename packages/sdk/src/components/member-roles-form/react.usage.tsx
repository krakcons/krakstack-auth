import { MemberRolesForm } from "@krak-stack/auth/member-roles-form/react";

export const EditRoles = ({ onSave }: { onSave: (roles: readonly string[]) => void }) => (
  <MemberRolesForm
    roles={[
      { value: "reviewer", label: "Reviewer" },
      { value: "editor", label: "Editor" },
    ]}
    defaultValue={["reviewer"]}
    messages={{ roles: "Project roles" }}
    onSubmit={onSave}
  />
);
