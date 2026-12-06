import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import type { DataTableColDef } from "@krak-stack/registry/data-table";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { LogOut, PencilIcon, Trash2 } from "lucide-react";
import type { AuthMember } from "../../auth/schema.js";
import { normalizeOrganizationRoles } from "../../roles.js";
import { DataTable } from "../appearance.js";
import { useAuth } from "../auth-provider/react.js";
import { organizationSwitcherMessages } from "../organization-switcher/messages.js";
import {
  memberRoleItems,
  memberTableScope,
  memberUserCell,
  organizationMembersTableBehaviours,
  organizationMembersTableLayers,
  organizationMembersTableOptions,
} from "./index.js";
import type {
  OrganizationMembersTableProps,
  ScopedMembersTableProps,
} from "./schema.js";

export type { OrganizationMembersTableProps } from "./schema.js";

type ReactProps = OrganizationMembersTableProps & {
  onEditRoles?: (member: AuthMember) => void;
  onLeave?: () => void;
  onRemove?: (member: AuthMember) => void;
};

const MembersTableModel = React.component(organizationMembersTableOptions)
  .make(organizationMembersTableBehaviours)
  .pipe(Component.provide(organizationMembersTableLayers));

export const OrganizationMembersTable = (props: ReactProps = {}) => {
  const auth = useAuth();
  const locale = useKrakstackLocale(props.locale);
  const scope = memberTableScope(
    props,
    auth
      ? {
          baseUrl: auth.baseUrl,
          session: AsyncResult.getOrElse(auth.sessionResult, () => null),
          organization: AsyncResult.getOrElse(
            auth.model.activeOrganization,
            () => null,
          ),
        }
      : undefined,
  );
  const { organizationId, baseUrl, currentUserId } = scope;
  if (!organizationId) return null;
  return (
    <MemberList
      key={JSON.stringify([baseUrl, organizationId, currentUserId])}
      {...props}
      {...scope}
      organizationId={organizationId}
      organizationSlug={scope.organizationSlug ?? organizationId}
      locale={locale}
    />
  );
};

const MemberList = ({
  onEditRoles,
  onLeave,
  onRemove,
  ...props
}: ReactProps & ScopedMembersTableProps) => {
  const {
    organizationSlug,
    baseUrl,
    locale,
    messages,
    currentUserId,
    canManageMembers,
    pending,
  } = props;
  const { queries } = React.useView(MembersTableModel, props);
  const members = queries?.members ?? AsyncResult.initial();

  const language = locale?.toLowerCase().split("-")[0] === "fr" ? "fr" : "en";
  const m = organizationSwitcherMessages(messages, language);
  const columns: DataTableColDef<AuthMember>[] = [
    {
      colId: "user",
      headerName: m.organization_member_user,
      type: "reference",
      typeOptions: { getItem: (member) => memberUserCell(member, baseUrl) },
    },
    {
      field: "role",
      headerName: m.organization_member_role,
      type: "list",
      typeOptions: {
        display: "list",
        emptyLabel: m.organization_role_member,
        getItems: (member) => memberRoleItems(member, m),
      },
    },
    {
      field: "createdAt",
      headerName: m.organization_member_joined,
      cellRenderer: ({ data }) =>
        new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(
          data.createdAt,
        ),
    },
  ];
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div>
        <h3 className="font-medium">{m.organization_members_heading}</h3>
        <p className="text-muted-foreground text-sm">
          {m.organization_members_description}
        </p>
      </div>
      {AsyncResult.isFailure(members) && (
        <p role="alert" className="text-destructive text-sm">
          {m.organization_members_load_error}
        </p>
      )}
      <div className="-m-1 min-w-0 overflow-x-auto p-1">
        <DataTable
          columnDefs={columns}
          rowData={
            AsyncResult.getOrElse(members, () => ({ members: [], total: 0 }))
              .members
          }
          features={{
            export: { baseName: `${organizationSlug}-members` },
            gallery: false,
            rowActions: {
              items: [
                {
                  name: m.organization_member_role_edit,
                  icon: <PencilIcon />,
                  visible: () =>
                    Boolean(!pending && canManageMembers && onEditRoles),
                  onClick: (member) => onEditRoles?.(member),
                },
                {
                  name: m.organization_member_leave,
                  icon: <LogOut />,
                  variant: "destructive",
                  visible: (member) =>
                    Boolean(
                      !pending && onLeave && member.userId === currentUserId,
                    ),
                  onClick: () => onLeave?.(),
                },
                {
                  name: m.organization_member_remove,
                  icon: <Trash2 />,
                  variant: "destructive",
                  visible: (member) =>
                    Boolean(
                      !pending &&
                      canManageMembers &&
                      onRemove &&
                      member.userId !== currentUserId &&
                      !normalizeOrganizationRoles(member.role).includes(
                        "owner",
                      ),
                    ),
                  onClick: (member) => onRemove?.(member),
                },
              ],
            },
          }}
          status={{
            empty: m.organization_members_empty,
            loading: AsyncResult.isInitial(members),
          }}
        />
      </div>
    </section>
  );
};
