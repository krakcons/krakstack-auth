import {
  DataTable as RegistryDataTable,
  type DataTableColumn,
  type DataTableRow,
} from "@krak-stack/registry/data-table/html";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import {
  Ban,
  LoaderCircle,
  ShieldOff,
  UserCog,
  User as UserIcon,
} from "@krak-stack/registry/lucide-effect";
import { Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { AlertDialog } from "effect/ui/kit";
import { Button } from "@/components/effectcn/button";
import {
  AlertDialogBackdrop,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
  AlertDialogViewport,
} from "@/components/effectcn/alert-dialog";
import type { AdminUser } from "../../admin/schema.js";
import { AdminUserBanForm } from "../admin-user-ban-form/html.js";
import { adminUserBanFormLabels } from "../admin-user-ban-form/index.js";
import { AuthProviderState } from "../auth-provider/index.js";
import { assetUrl } from "../utils.js";
import {
  adminUserRoles,
  adminUsersColumnLabels,
  adminUsersLabels,
  adminUsersResult,
  adminUsersTableBehaviours,
  adminUsersTableOptions,
  adminUsersTableLayers,
  AdminUsersTableEvents,
  AdminUsersTableMessage as Message,
  canRunAdminUserAction,
  type AdminUsersLabels,
} from "./index.js";
import { AdminUserAction, AdminUsersTablePropsSchema } from "./schema.js";

export type { AdminUsersTableProps } from "./schema.js";
export { AdminUsersTableEvents } from "./index.js";

// The registry declaration widens DataTable's requirements to `any`.
// Its built-in commands do not require a consumer-provided service.
type DataTableWithoutRequirements<T> =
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
const DataTable = RegistryDataTable as DataTableWithoutRequirements<
  typeof RegistryDataTable
>;

const columns = (
  m: AdminUsersLabels,
  users: readonly AdminUser[],
): readonly DataTableColumn[] => {
  const labels = adminUsersColumnLabels(m);
  return [
    {
      id: "email",
      headerName: labels.email,
      type: "reference",
      minWidth: 192,
      typeOptions: {
        imageVariant: "square",
        appearance: "resource",
        fallbackIcons: Object.fromEntries(
          users.map(({ id }) => [id, UserIcon]),
        ),
      },
    },
    {
      id: "organizations",
      headerName: labels.organizations,
      type: "list",
      filterable: false,
      emptyLabel: "-",
      display: "icon",
    },
    {
      id: "projects",
      headerName: labels.projects,
      type: "list",
      filterable: false,
      emptyLabel: "-",
      display: "icon",
    },
    {
      id: "emailVerified",
      headerName: labels.emailVerified,
      type: "boolean",
      typeOptions: {
        trueLabel: m.admin_column_verified,
        falseLabel: m.admin_column_unverified,
      },
    },
    { id: "role", headerName: labels.role, type: "text" },
    {
      id: "banned",
      headerName: labels.banned,
      type: "boolean",
      typeOptions: {
        trueLabel: m.admin_status_banned,
        falseLabel: m.admin_status_active,
      },
    },
    {
      id: "lastSignedIn",
      headerName: labels.lastSignedIn,
      type: "dateTime",
      emptyLabel: "-",
    },
    { id: "createdAt", headerName: labels.createdAt, type: "date" },
  ];
};

const userRow = (
  user: AdminUser,
  m: AdminUsersLabels,
  pending: boolean,
  impersonating: boolean,
  baseUrl?: string,
): DataTableRow => {
  const actions = [
    {
      id: "impersonate",
      name: m.admin_action_impersonate,
      icon: impersonating ? LoaderCircle : UserCog,
    },
    { id: "ban", name: m.admin_action_ban, variant: "destructive", icon: Ban },
    { id: "unban", name: m.admin_action_unban, icon: ShieldOff },
  ] as const;
  return {
    id: user.id,
    label: user.email,
    cells: {
      email: {
        label: user.email,
        description: user.name,
        imageSrc: assetUrl(user.image, baseUrl),
      },
      organizations: user.organizations.map(({ id, name, logo }) => ({
        value: id,
        label: name,
        imageSrc: assetUrl(logo, baseUrl),
      })),
      projects: user.projects.map(({ id, name, logo }) => ({
        value: id,
        label: name,
        imageSrc: assetUrl(logo, baseUrl),
      })),
      emailVerified: user.emailVerified,
      role: adminUserRoles(user.role).join(", ") || m.user_role_default,
      banned: Boolean(user.banned),
      lastSignedIn: user.lastSignedIn?.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
    },
    actions: actions
      .filter(({ id }) => canRunAdminUserAction(id, user))
      .map((action) => ({ ...action, disabled: pending })),
  };
};

const Table = Html.component(adminUsersTableOptions).make({
  ...adminUsersTableBehaviours,
  view: (h, model) => {
    const m = adminUsersLabels(h.props.locale, h.props.messages);
    const { users, total, loading, failed } = adminUsersResult(h.queries.users);
    const { banSelection } = model;
    const search = h.props.search ?? model.search;
    const alert = (text: string) =>
      h.p
        .attr("role", "alert")
        .class("text-sm text-destructive")
        .children(text);

    return h.div.children(
      model.impersonationError !== null &&
        alert(model.impersonationError || m.admin_error_impersonate),
      DataTable(h, {
        props: {
          className: h.props.className,
          initialState: { columnVisibility: { projects: false } },
          locale: h.props.locale,
          label: m.admin_table,
          columnDefs: columns(m, users),
          rowData: users.map((user) =>
            userRow(
              user,
              m,
              model.impersonating || banSelection !== null,
              model.impersonating,
              h.props.baseUrl,
            ),
          ),
          state: search,
          status: {
            loading,
            error: failed ? m.admin_error_access_required : undefined,
          },
          sortMode: "server",
          features: {
            columnVisibility: true,
            export: { baseName: "users" },
            pagination: { mode: "server", rowCount: total },
            refresh: true,
          },
        },
        onEmit: (event) => {
          if (event._tag === "StateChanged")
            return Message.SearchChanged({ search: event.state });
          if (event._tag === "RefreshRequested")
            return Message.RefreshRequested();
          if (event._tag === "RowActionRequested") {
            const { rowId, actionId } = event;
            const user = users.find(({ id }) => id === rowId);
            if (!user || !Schema.is(AdminUserAction)(actionId))
              return undefined;
            const { id, name, email, banned } = user;
            return Message.ActionRequested({
              action: actionId,
              user: { id, name, email, banned },
            });
          }
          return undefined;
        },
      }),
      banSelection &&
        AlertDialog(h, {
          props: { open: true },
          onEmit: (event) =>
            event._tag === "RequestedClose"
              ? Message.BanFormClosed()
              : undefined,
          view: (dialog) => {
            const copy = adminUserBanFormLabels(h.props.locale)[
              banSelection.action
            ];
            const { email, name } = banSelection.user;
            return (
              dialog.portal(h.div)?.children(
                AlertDialogBackdrop(h, dialog, { class: "z-50" }),
                AlertDialogViewport(h, dialog, { class: "z-50" }).children(
                  AlertDialogPopup(h, dialog, {
                    class: "max-h-[85vh] max-w-lg overflow-y-auto",
                  }).children(
                    AlertDialogHeader(h).children(
                      AlertDialogTitle(h, dialog).children(copy.title),
                      AlertDialogDescription(h, dialog).children(
                        copy.description
                          .replace("{name}", () => name)
                          .replace("{email}", () => email),
                      ),
                    ),
                    Button(h, {
                      variant: "outline",
                      props: { type: "button" },
                      onPress: Message.BanFormClosed(),
                    }).children(adminUserBanFormLabels(h.props.locale).cancel),
                    AdminUserBanForm(h, {
                      key: `${banSelection.action}:${banSelection.user.id}`,
                      props: {
                        ...banSelection,
                        baseUrl: h.props.baseUrl,
                        locale: h.props.locale,
                      },
                      onEmit: {
                        Submit: () => Message.BanFormSaved(),
                      },
                    }),
                  ),
                ),
              ) ?? h.div
            );
          },
        }),
    );
  },
});

export const AdminUsersTable = Html.component({
  name: "AdminUsersTableContext",
  props: AdminUsersTablePropsSchema,
  model: Schema.Null,
  message: AdminUsersTableEvents,
  events: AdminUsersTableEvents,
  reads: {
    auth: { owner: AuthProviderState, optional: true },
    locale: krakstackLocaleRead,
  },
  restore: false,
})
  .make({
    init: () => null,
    update: ($, event) => $.emit(event),
    view: (h) => {
      const auth = h.reads.auth;
      const baseUrl = h.props.baseUrl ?? auth?.baseUrl;
      const projectId = h.props.projectId === undefined && baseUrl === auth?.baseUrl
        ? auth?.projectId
        : h.props.projectId;
      return Table(h, {
        key: JSON.stringify([baseUrl, projectId]),
        props: {
          ...h.props,
          baseUrl,
          projectId,
          locale:
            h.props.locale ?? h.reads.auth?.locale ?? h.reads.locale?.locale,
        },
        onEmit: { SearchChanged: (event) => event },
      });
    },
  })
  .pipe(Component.provide(adminUsersTableLayers));
