import { useAtomSet, useAtomValue } from "@effect/atom-react";
import type { DataTableColDef } from "@krak-stack/registry/data-table";
import { ErrorMessage } from "@krak-stack/registry/effect-form";
import { useModel } from "@krak-stack/registry/effect-ui-adapter/react";
import { Query, type QueryType } from "@krak-stack/registry/query";
import { Schema } from "effect";
import { Atom } from "effect/reactivity";
import { Component, View } from "effect/ui";
import { Ban, Loader2, ShieldOff, UserCog, UserIcon } from "lucide-react";
import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import type { AdminUser } from "../../admin/schema.js";
import {
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AppBrand,
  DataTable,
} from "../appearance.js";
import { useAuth } from "../auth-provider/react.js";
import { emailDescription } from "../email-description.js";
import { assetUrl } from "../utils.js";
import {
  adminUserRoles,
  adminUsersColumnLabels,
  adminUsersFamilyKey,
  adminUsersLabels,
  adminUsersResult,
  adminUsersTableBehaviours,
  adminUsersTableOptions,
  AdminUsersTableMessage as Message,
  canRunAdminUserAction,
  initialAdminUsersSearch,
  RunAdminUserAction,
  usersAtom,
  type AdminUsersLabels,
} from "./index.js";
import type { AdminUserAction, AdminUsersTableProps } from "./schema.js";

const AdminUsersModel = Component.define(adminUsersTableOptions)
  .make({ ...adminUsersTableBehaviours, view: () => View.text("") })
  .pipe(Component.provide(RunAdminUserAction.live));

const makeTableAtoms = (initial: {
  baseUrl?: string | undefined;
  projectId?: string | null | undefined;
  reloadKey: number;
  search: QueryType;
}) => {
  const request = Atom.make(initial);
  const result = Atom.optimistic(
    Atom.make((get) => {
      const { baseUrl, projectId, reloadKey, search } = get(request);
      return get.result(
        usersAtom(baseUrl)(adminUsersFamilyKey(search, projectId, reloadKey)),
        { suspendOnWaiting: true },
      );
    }),
  );
  return { request, result };
};

export function AdminUsersTable({
  onSearchChange,
  ...input
}: AdminUsersTableProps & {
  onSearchChange?: (search: QueryType) => void;
}) {
  const auth = useAuth();
  const baseUrl = input.baseUrl ?? auth?.baseUrl;
  const projectId =
    input.projectId === undefined ? auth?.projectId : input.projectId;
  const { search, reloadKey = 0, locale = auth?.locale } = input;
  const m = adminUsersLabels(locale);
  // Without a callback, a supplied query seeds local search instead.
  const controlledSearch = onSearchChange ? search : undefined;
  const [localSearch, setLocalSearch] = useState(
    () => search ?? initialAdminUsersSearch,
  );
  useEffect(() => {
    if (search && !onSearchChange) setLocalSearch(search);
  }, [search, onSearchChange]);
  const currentSearch = controlledSearch ?? localSearch;
  const [table] = useState(() =>
    makeTableAtoms({
      baseUrl,
      projectId,
      reloadKey,
      search: currentSearch,
    }),
  );
  const setRequest = useAtomSet(table.request);
  const { model, send } = useModel(AdminUsersModel, { baseUrl });

  const effectiveReloadKey = reloadKey + model.refreshKey;
  useEffect(() => {
    setRequest({
      baseUrl,
      projectId,
      reloadKey: effectiveReloadKey,
      search: currentSearch,
    });
  }, [baseUrl, projectId, effectiveReloadKey, currentSearch, setRequest]);
  const { users, total, loading, failed } = adminUsersResult(
    useAtomValue(table.result),
  );
  const act = (
    action: AdminUserAction,
    { id, name, email, banned }: AdminUser,
  ) =>
    send(
      Message.ActionRequested({ action, user: { id, name, email, banned } }),
    );
  const confirm = model.confirmation;
  const banning = confirm?.action === "ban";
  const pending = model.pending !== null;

  return (
    <>
      {failed ? <ErrorMessage text={m.admin_error_access_required} /> : null}
      {model.impersonationError !== null ? (
        <ErrorMessage
          text={model.impersonationError || m.admin_error_impersonate}
        />
      ) : null}
      <DataTable
        columnDefs={userColumns(m, baseUrl)}
        locale={input.locale}
        rowData={users}
        features={{
          columnVisibility: true,
          export: { baseName: "users" },
          gallery: false,
          pagination: { mode: "server", rowCount: total },
          refresh: () => send(Message.RefreshRequested()),
          rowActions: {
            items: [
              {
                name: m.admin_action_impersonate,
                icon:
                  model.pending === "impersonate" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <UserCog className="size-4" />
                  ),
                onClick: (user) => act("impersonate", user),
                visible: (user) => canRunAdminUserAction("impersonate", user),
              },
              {
                name: m.admin_action_ban,
                icon: <Ban className="size-4" />,
                variant: "destructive",
                onClick: (user) => act("ban", user),
                visible: (user) => canRunAdminUserAction("ban", user),
              },
              {
                name: m.admin_action_unban,
                icon: <ShieldOff className="size-4" />,
                onClick: (user) => act("unban", user),
                visible: (user) => canRunAdminUserAction("unban", user),
              },
            ],
          },
        }}
        state={currentSearch}
        onStateChange={({ page, pageSize, globalFilter, sort, filters }) => {
          const nextSearch = Schema.decodeSync(Query)({
            page,
            pageSize,
            globalFilter,
            sort,
            filters,
          });
          if (controlledSearch === undefined) setLocalSearch(nextSearch);
          onSearchChange?.(nextSearch);
        }}
        status={{ loading }}
      />
      {confirm ? (
        <AlertDialog
          open
          onOpenChange={(open) =>
            !open && send(Message.ConfirmationDismissed())
          }
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {banning ? m.admin_ban_title : m.admin_unban_title}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {emailDescription(
                  banning ? m.admin_ban_description : m.admin_unban_description,
                  confirm.user.email,
                  confirm.user.name,
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            {model.confirmationError !== null ? (
              <ErrorMessage
                text={
                  model.confirmationError ||
                  (banning ? m.admin_error_ban : m.admin_error_unban)
                }
              />
            ) : null}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={pending}>
                {m.form_cancel}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => send(Message.ActionConfirmed())}
                disabled={pending}
              >
                {pending ? (
                  <Loader2 className="animate-spin" data-icon="inline-start" />
                ) : null}
                {banning ? m.admin_action_ban : m.admin_action_unban}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </>
  );
}

export function useAdminUsersTotal(search: QueryType) {
  const auth = useAuth();
  return adminUsersResult(
    useAtomValue(
      usersAtom(auth?.baseUrl)(adminUsersFamilyKey(search, auth?.projectId, 0)),
    ),
  ).total;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const relationshipColumn = (
  field: "organizations" | "projects",
  headerName: string,
  baseUrl?: string,
): DataTableColDef<AdminUser> => ({
  field,
  headerName,
  filterable: false,
  type: "list",
  typeOptions: {
    emptyLabel: "-",
    getItems: (user) =>
      user[field].map(({ id, name, logo }) => {
        const image = assetUrl(logo, baseUrl);
        return {
          label: name,
          value: id,
          icon: image ? (
            <img alt="" className="size-full object-cover" src={image} />
          ) : (
            initials(name)
          ),
        };
      }),
    display: "icon",
  },
});

const userColumns = (
  m: AdminUsersLabels,
  baseUrl?: string,
): DataTableColDef<AdminUser>[] => {
  const headers = adminUsersColumnLabels(m);
  return [
    {
      field: "email",
      headerName: headers.email,
      cellRenderer: ({ data }) => {
        const image = assetUrl(data.image);
        return (
          <AppBrand
            label={data.email}
            subtitle={data.name}
            icon={UserIcon}
            className="min-w-48"
            {...(image ? { imageSrc: image } : {})}
          />
        );
      },
    },
    relationshipColumn("organizations", headers.organizations, baseUrl),
    relationshipColumn("projects", headers.projects, baseUrl),
    {
      field: "emailVerified",
      headerName: headers.emailVerified,
      type: "boolean",
      typeOptions: {
        trueLabel: m.admin_column_verified,
        falseLabel: m.admin_column_unverified,
      },
    },
    {
      field: "role",
      headerName: headers.role,
      filterValueGetter: ({ data }) => data.role ?? "user",
      cellRenderer: ({ data }) =>
        adminUserRoles(data.role).join(", ") || m.user_role_default,
    },
    {
      field: "banned",
      headerName: headers.banned,
      type: "boolean",
      filterValueGetter: ({ data }) => Boolean(data.banned),
      typeOptions: {
        trueLabel: m.admin_status_banned,
        falseLabel: m.admin_status_active,
      },
    },
    {
      field: "lastSignedIn",
      headerName: headers.lastSignedIn,
      type: "dateTime",
      cellRenderer: ({ data }) => (
        <span className="text-muted-foreground text-sm">
          {data.lastSignedIn
            ? new Date(data.lastSignedIn).toLocaleString()
            : "-"}
        </span>
      ),
    },
    {
      field: "createdAt",
      headerName: headers.createdAt,
      type: "date",
      cellRenderer: ({ data }) => (
        <span className="text-muted-foreground text-sm">
          {new Date(data.createdAt).toLocaleDateString()}
        </span>
      ),
    },
  ];
};
