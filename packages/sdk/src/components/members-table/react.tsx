import type { DataTableColDef } from "@krak-stack/registry/data-table";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import type { ReactNode } from "react";
import { DataTable } from "../appearance.js";
import { memberHasAction, membersTableCopy } from "./index.js";
import {
  MembersTableEvent,
  type MembersTableProps as SharedProps,
  type MembersTableRow,
} from "./schema.js";

export type { MembersTableMessages, MembersTableRow } from "./schema.js";
export { MembersTableEvent };

export type MembersTableProps = SharedProps & {
  actionIcons?: Readonly<Record<string, ReactNode>>;
  onAction?: (event: typeof MembersTableEvent.Type) => void;
};

export const MembersTable = (props: MembersTableProps) => {
  const { onAction } = props;
  const { language, messages: m } = membersTableCopy(
    useKrakstackLocale(props.locale),
    props.messages,
  );
  const date = new Intl.DateTimeFormat(language, { dateStyle: "medium" });
  const columns: DataTableColDef<MembersTableRow>[] = [
    {
      colId: "user",
      headerName: m.user,
      type: "reference",
      typeOptions: { getItem: (member) => member.user },
    },
    {
      field: "roles",
      headerName: m.roles,
      type: "list",
      typeOptions: {
        display: "list",
        emptyLabel: m.noRoles,
        getItems: (member) => member.roles,
      },
    },
    {
      field: "joinedAt",
      headerName: m.joined,
      cellRenderer: ({ data }) => date.format(data.joinedAt),
    },
  ];
  return (
    <DataTable<MembersTableRow>
      columnDefs={columns}
      rowData={props.members}
      getRowId={(member) => member.id}
      features={{
        export: props.exportName ? { baseName: props.exportName } : false,
        gallery: false,
        rowActions: {
          items: (props.actions ?? []).map((action) => {
            const available = (member: MembersTableRow) =>
              !props.pending && memberHasAction(member, action.id);
            return {
              ...action,
              icon: props.actionIcons?.[action.id],
              visible: (member) => Boolean(onAction && available(member)),
              onClick: (member) => {
                if (available(member))
                  onAction?.(
                    MembersTableEvent.ActionRequested({
                      actionId: action.id,
                      memberId: member.id,
                    }),
                  );
              },
            };
          }),
        },
      }}
      status={{ empty: m.empty, loading: props.loading, error: props.error }}
    />
  );
};
