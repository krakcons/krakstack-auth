import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import {
  DataTable as RegistryDataTable,
  type DataTableRow,
} from "@krak-stack/registry/data-table/html";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { normalizeOrganizationRoles } from "../../roles.js";
import {
  AuthProviderState,
  resolveKrakstackAuthLocale,
  type AuthProviderSharedState,
} from "../auth-provider/index.js";
import { organizationSwitcherMessages } from "../organization-switcher/messages.js";
import {
  memberRoleItems,
  memberTableScope,
  memberUserCell,
  organizationMembersTableBehaviours,
  organizationMembersTableLayers,
  organizationMembersTableOptions,
} from "./index.js";
import {
  OrganizationMembersTableEvent,
  OrganizationMembersTableMessage as Message,
  OrganizationMembersTablePropsSchema,
  type OrganizationMembersTableProps,
} from "./schema.js";

export type { OrganizationMembersTableProps } from "./schema.js";
export { OrganizationMembersTableEvent } from "./schema.js";

// The registry table provides its own commands.
type SelfContained<T> =
  T extends Component.Component<
    infer N,
    infer P,
    infer M,
    infer Msg,
    infer E,
    infer _R,
    infer H,
    infer Q,
    infer S
  >
    ? Component.Component<N, P, M, Msg, E, never, H, Q, S>
    : never;
const DataTable = RegistryDataTable as SelfContained<typeof RegistryDataTable>;

const organizationContext = (
  props: OrganizationMembersTableProps,
  auth?: AuthProviderSharedState,
) =>
  memberTableScope(
    props,
    auth
      ? {
          baseUrl: auth.baseUrl,
          session: AsyncResult.getOrElse(
            AsyncResult.map(auth.session, Redacted.value),
            () => null,
          ),
          organization: AsyncResult.getOrElse(
            auth.activeOrganization,
            () => null,
          ),
        }
      : undefined,
  );

const ScopedMembersTable = Html.component(organizationMembersTableOptions)
  .make({
    ...organizationMembersTableBehaviours,
    view: (h) => {
      const {
        organizationId,
        organizationSlug,
        baseUrl,
        currentUserId,
        canManageMembers,
        pending,
      } = h.props;
      const locale = resolveKrakstackAuthLocale(h.props.locale);
      const m = organizationSwitcherMessages(h.props.messages, locale);
      const members =
        AsyncResult.getOrElse(h.queries.members, () => null)?.members ?? [];
      const emit = (event: typeof OrganizationMembersTableEvent.Type) =>
        Message.ActionRequested({ event });
      return h.section.class("grid gap-3").children(
        h.h3.class("font-medium").children(m.organization_members_heading),
        h.p
          .class("text-muted-foreground text-sm")
          .children(m.organization_members_description),
        DataTable(h, {
          key: JSON.stringify([baseUrl, organizationId, currentUserId]),
          props: {
            label: m.organization_members_heading,
            locale,
            columnDefs: [
              {
                id: "user",
                type: "reference",
                headerName: m.organization_member_user,
              },
              {
                id: "role",
                type: "list",
                display: "list",
                emptyLabel: m.organization_role_member,
                headerName: m.organization_member_role,
              },
              {
                id: "joined",
                type: "date",
                headerName: m.organization_member_joined,
              },
            ],
            rowData: members.map((member): DataTableRow => {
              const user = memberUserCell(member, baseUrl);
              const roles = memberRoleItems(member, m);
              const self = member.userId === currentUserId;
              return {
                id: member.id,
                label: user.label,
                cells: {
                  user,
                  role: roles,
                  joined: member.createdAt.toISOString(),
                },
                actions: [
                  ...(canManageMembers
                    ? [
                        {
                          id: "roles",
                          name: m.organization_member_role_edit,
                          disabled: pending,
                        },
                      ]
                    : []),
                  ...(self
                    ? [
                        {
                          id: "leave",
                          name: m.organization_member_leave,
                          variant: "destructive" as const,
                          disabled: pending,
                        },
                      ]
                    : canManageMembers &&
                        !roles.some(({ value }) => value === "owner")
                      ? [
                          {
                            id: "remove",
                            name: m.organization_member_remove,
                            variant: "destructive" as const,
                            disabled: pending,
                          },
                        ]
                      : []),
                ],
              };
            }),
            features: {
              export: {
                baseName: `${organizationSlug}-members`,
              },
            },
            status: {
              empty: m.organization_members_empty,
              loading: AsyncResult.isInitial(h.queries.members),
              error: AsyncResult.isFailure(h.queries.members)
                ? m.organization_members_load_error
                : undefined,
            },
          },
          onEmit: (event) => {
            if (pending || event._tag !== "RowActionRequested") return;
            const member = members.find(({ id }) => id === event.rowId);
            if (!member) return;
            const target = { organizationId, memberId: member.id };
            const self = member.userId === currentUserId;
            if (event.actionId === "roles" && canManageMembers)
              return emit(OrganizationMembersTableEvent.EditRoles(target));
            if (event.actionId === "leave" && self)
              return emit(OrganizationMembersTableEvent.Leave(target));
            if (
              event.actionId === "remove" &&
              canManageMembers &&
              !self &&
              !normalizeOrganizationRoles(member.role).includes("owner")
            )
              return emit(OrganizationMembersTableEvent.Remove(target));
          },
        }),
      );
    },
  })
  .pipe(Component.provide(organizationMembersTableLayers));

export const OrganizationMembersTable = Html.component({
  name: "OrganizationMembersTable",
  props: OrganizationMembersTablePropsSchema,
  model: Schema.Null,
  message: OrganizationMembersTableEvent,
  events: OrganizationMembersTableEvent,
  restore: false,
  reads: {
    auth: { owner: AuthProviderState, optional: true },
    locale: krakstackLocaleRead,
  },
}).make({
  init: () => null,
  update: ($, event) => $.emit(event),
  view: (h) => {
    const scope = organizationContext(h.props, h.reads.auth);
    const { baseUrl, organizationId, currentUserId } = scope;
    if (!organizationId) return h.div;
    return ScopedMembersTable(h, {
      key: JSON.stringify([baseUrl, organizationId, currentUserId]),
      props: {
        ...h.props,
        ...scope,
        organizationId,
        organizationSlug: scope.organizationSlug ?? organizationId,
        locale: h.props.locale ?? h.reads.locale?.locale,
      },
      onEmit: (event) => event,
    });
  },
});
