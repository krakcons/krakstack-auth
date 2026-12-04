import {
  DataTable as RegistryDataTable,
  type DataTableColumn,
  type DataTableRow,
} from "@krak-stack/registry/data-table/html";
import { Button } from "@krak-stack/registry/effectcn/form";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Loader2 } from "@krak-stack/registry/lucide-effect";
import { Schema } from "effect";
import { AtomRegistry } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { AlertDialog } from "effect/ui/kit";
import type { AdminUser } from "../../admin/schema.js";
import { AuthProviderState } from "../auth-provider/index.js";
import { assetUrl } from "../utils.js";
import {
  adminUserRoles,
  adminUsersColumnLabels,
  adminUsersFamilyKey,
  adminUsersLabels,
  adminUsersResult,
  adminUsersTableBehaviours,
  adminUsersTableOptions,
  AdminUsersResult,
  AdminUsersTableEvents,
  AdminUsersTableMessage as Message,
  canRunAdminUserAction,
  RunAdminUserAction,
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

const columns = (m: AdminUsersLabels): readonly DataTableColumn[] => {
  const labels = adminUsersColumnLabels(m);
  return [
    { id: "email", headerName: labels.email, type: "reference", minWidth: 192 },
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
): DataTableRow => {
  const actions = [
    { id: "impersonate", name: m.admin_action_impersonate },
    { id: "ban", name: m.admin_action_ban, variant: "destructive" },
    { id: "unban", name: m.admin_action_unban },
  ] as const;
  return {
    id: user.id,
    label: user.email,
    cells: {
      email: {
        label: user.email,
        description: user.name,
        imageSrc: assetUrl(user.image),
      },
      organizations: user.organizations.map(({ id, name }) => ({
        value: id,
        label: name,
      })),
      projects: user.projects.map(({ id, name }) => ({
        value: id,
        label: name,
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

const Table = Html.component({
  ...adminUsersTableOptions,
  reads: {
    result: {
      owner: AdminUsersResult,
      select: (
        model: typeof adminUsersTableOptions.model.Type,
        props: typeof AdminUsersTablePropsSchema.Type,
      ) => ({
        baseUrl: props.baseUrl,
        key: adminUsersFamilyKey(
          props.search ?? model.search,
          props.projectId,
          (props.reloadKey ?? 0) + model.refreshKey,
        ),
      }),
    },
  },
}).make({
  ...adminUsersTableBehaviours,
  view: (h, model) => {
    const m = adminUsersLabels(h.props.locale);
    const { users, total, loading, failed } = adminUsersResult(h.reads.result);
    const pending = model.pending !== null;
    const confirmation = model.confirmation;
    const banning = confirmation?.action === "ban";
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
          locale: h.props.locale,
          label: m.admin_table,
          columnDefs: columns(m),
          rowData: users.map((user) => userRow(user, m, pending)),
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
      AlertDialog(h, {
        props: { open: confirmation !== null },
        onEmit: (event) =>
          event._tag === "RequestedClose"
            ? Message.ConfirmationDismissed()
            : undefined,
        view: (dialog) => {
          if (!confirmation) return h.div;
          const { user } = confirmation;
          const description = (
            banning ? m.admin_ban_description : m.admin_unban_description
          ).replace("{name}", () => user.name);
          const [before, after] = description.split("{email}", 2);
          return h.div.children(
            dialog.portal(h.div)?.children(
              dialog.backdrop(h.div.class("fixed inset-0 bg-black/30")),
              dialog
                .viewport(
                  h.div.class("fixed inset-0 grid place-items-center p-4"),
                )
                .children(
                  dialog
                    .popup(
                      h.div.class(
                        "grid w-full max-w-lg gap-4 rounded-lg border bg-popover p-6 text-popover-foreground",
                      ),
                    )
                    .children(
                      dialog
                        .title(h.h2.class("font-semibold"))
                        .children(
                          banning ? m.admin_ban_title : m.admin_unban_title,
                        ),
                      dialog
                        .description(h.p.class("text-sm text-muted-foreground"))
                        .children(
                          before,
                          after !== undefined && h.strong.children(user.email),
                          after,
                        ),
                      model.confirmationError !== null &&
                        alert(
                          model.confirmationError ||
                            (banning ? m.admin_error_ban : m.admin_error_unban),
                        ),
                      h.div.class("flex justify-end gap-2").children(
                        dialog
                          .initialFocus(
                            dialog.close(
                              Button(h, {
                                variant: "outline",
                                props: { type: "button", disabled: pending },
                              }),
                            ),
                          )
                          .children(m.form_cancel),
                        Button(h, {
                          props: { type: "button", disabled: pending },
                          onPress: Message.ActionConfirmed(),
                        }).children(
                          pending &&
                            Loader2(h, { size: 16, className: "animate-spin" }),
                          banning ? m.admin_action_ban : m.admin_action_unban,
                        ),
                      ),
                    ),
                ),
            ),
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
    view: (h) =>
      Table(h, {
        props: {
          ...h.props,
          baseUrl: h.props.baseUrl ?? h.reads.auth?.baseUrl,
          projectId:
            h.props.projectId === undefined
              ? h.reads.auth?.projectId
              : h.props.projectId,
          locale:
            h.props.locale ?? h.reads.auth?.locale ?? h.reads.locale?.locale,
        },
        onEmit: { SearchChanged: (event) => event },
      }),
  })
  .pipe(Component.provide([AtomRegistry.layer, RunAdminUserAction.live]));
