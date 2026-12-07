import { MembersTable, type MembersTableRow } from "@krak-stack/auth/members-table/react";

export const ProjectMembers = ({
  members,
  onEdit,
}: {
  members: readonly MembersTableRow[];
  onEdit: (id: string) => void;
}) => (
  <MembersTable
    members={members}
    actions={[{ id: "edit", name: "Edit roles" }]}
    onAction={({ actionId, memberId }) => {
      if (actionId === "edit") onEdit(memberId);
    }}
  />
);
