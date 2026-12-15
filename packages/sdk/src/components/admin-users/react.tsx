import type { DataTableColDef } from "@krak-stack/registry/data-table";
import { FieldError } from "@/components/ui/field";
import { AlertDialog, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { Query, type QueryType } from "@krak-stack/registry/query";
import { Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Ban, Loader2, ShieldOff, UserCog, UserIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { AdminUser } from "../../admin/schema.js";
import { AdminUserBanForm } from "../admin-user-ban-form/react.js";
import { adminUserBanFormLabels } from "../admin-user-ban-form/index.js";
import {
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AppBrand,
  DataTable,
  type AuthUIClassNames,
} from "../appearance.js";
import { emailDescription } from "../email-description.js";
import { useAuth } from "../auth-provider/react.js";
import { assetUrl } from "../utils.js";
import {
  adminUserRoles,
  adminUsersColumnLabels,
  adminUsersLabels,
  adminUsersResult,
  adminUsersTableBehaviours,
  adminUsersTableLayers,
  adminUsersTableOptions,
  AdminUsersTableMessage as Message,
  canRunAdminUserAction,
  initialAdminUsersSearch,
  type AdminUsersLabels,
} from "./index.js";
import type { AdminUserAction, AdminUsersTableProps } from "./schema.js";

const makeAdminUsersModel = () =>
  React.component(adminUsersTableOptions)
    .make(adminUsersTableBehaviours)
    .pipe(Component.provide(adminUsersTableLayers));
const AdminUsersModel = makeAdminUsersModel();

export type AdminUsersTableReactProps = AdminUsersTableProps & {
  classNames?: NonNullable<AuthUIClassNames["table"]>["classNames"];
  onSearchChange?: (search: QueryType) => void;
  onTotalChange?: (total: number) => void;
};

export function AdminUsersTable({
  onSearchChange,
  onTotalChange,
  ...input
}: AdminUsersTableReactProps) {
  const auth = useAuth();
  const baseUrl = input.baseUrl ?? auth?.baseUrl;
  const projectId =
    input.projectId === undefined && baseUrl === auth?.baseUrl
      ? auth?.projectId
      : input.projectId;
  const { search, reloadKey = 0 } = input;
  const locale = useKrakstackLocale(input.locale ?? auth?.locale);
  return <ScopedAdminUsersTable
    key={JSON.stringify([baseUrl, projectId])}
    input={input}
    scope={{ baseUrl, projectId, reloadKey, locale, search }}
    onSearchChange={onSearchChange}
    onTotalChange={onTotalChange}
  />;
}

const ScopedAdminUsersTable = ({ input, scope, onSearchChange, onTotalChange }: {
  input: AdminUsersTableReactProps;
  scope: AdminUsersTableProps;
  onSearchChange: ((search: QueryType) => void) | undefined;
  onTotalChange: ((total: number) => void) | undefined;
}) => {
  const { baseUrl, locale, search } = scope;
  const m = adminUsersLabels(locale, input.messages);
  // Without a callback, a supplied query seeds local search instead.
  const controlledSearch = onSearchChange ? search : undefined;
  const [localSearch, setLocalSearch] = useState(
    () => search ?? initialAdminUsersSearch,
  );
  useEffect(() => {
    if (search && !onSearchChange) setLocalSearch(search);
  }, [search, onSearchChange]);
  const currentSearch = controlledSearch ?? localSearch;
  const { model, queries, send } = React.useView(AdminUsersModel, { ...scope, search: currentSearch });
  const { users, total, loading, failed } = adminUsersResult(
    queries?.users ?? AsyncResult.initial(),
  );
  useEffect(() => onTotalChange?.(total), [onTotalChange, total]);
  const act = (
    action: AdminUserAction,
    { id, name, email, banned }: AdminUser,
  ) =>
    send(
      Message.ActionRequested({ action, user: { id, name, email, banned } }),
    );

  return (
    <>
      {failed ? <FieldError>{m.admin_error_access_required}</FieldError> : null}
      {model.impersonationError !== null ? (
        <FieldError>
          {model.impersonationError || m.admin_error_impersonate}
        </FieldError>
      ) : null}
      <DataTable
        {...(input.className === undefined ? {} : { className: input.className })}
        {...(input.classNames === undefined ? {} : { classNames: input.classNames })}
        initialState={{ columnVisibility: { projects: false } }}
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
                icon: model.impersonating ? (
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
      {model.banSelection ? (
        <AlertDialog
          open
          onOpenChange={(open) => !open && send(Message.BanFormClosed())}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {
                  adminUserBanFormLabels(locale)[model.banSelection.action]
                    .title
                }
              </AlertDialogTitle>
              <AlertDialogDescription>
                {emailDescription(
                  adminUserBanFormLabels(locale)[model.banSelection.action]
                    .description,
                  model.banSelection.user.email,
                  model.banSelection.user.name,
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div>
              <AlertDialogCancel>{adminUserBanFormLabels(locale).cancel}</AlertDialogCancel>
            </div>
            <AdminUserBanForm
              key={`${model.banSelection.action}:${model.banSelection.user.id}`}
              {...model.banSelection}
              baseUrl={baseUrl}
              locale={locale}
              onSubmit={() => send(Message.BanFormSaved())}
            />
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </>
  );
};

export function useAdminUsersTotal(search: QueryType) {
  const auth = useAuth();
  const baseUrl = auth?.baseUrl;
  const projectId = auth?.projectId;
  // A new component identity clears the old scope's snapshot before rendering.
  const component = useMemo(makeAdminUsersModel, [baseUrl, projectId]);
  const { queries } = React.useView(component, { baseUrl, projectId, search });
  const result = queries?.users;
  return result && AsyncResult.isSuccess(result) ? result.value.meta.total : 0;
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
        const image = assetUrl(data.image, baseUrl);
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
