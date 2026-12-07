import { MembersTable, type MembersTableRow } from "@krak-stack/auth/members-table/html";
import type { Html } from "effect/ui/html";

export const projectMembers = <Msg>(
  h: Html.H<Msg>,
  members: readonly MembersTableRow[],
  editRoles: (id: string) => Msg,
) =>
  MembersTable(h, {
    props: {
      members,
      actions: [{ id: "edit", name: "Edit roles" }],
    },
    onEmit: {
      ActionRequested: ({ actionId, memberId }) =>
        actionId === "edit" ? editRoles(memberId) : undefined,
    },
  });
