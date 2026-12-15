import { Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { Building2, Pencil, Trash2, UserCog } from "lucide-react";
import { type DataTableColDef } from "@krak-stack/registry/data-table";
import { Query, type QueryType } from "@krak-stack/registry/query";
import { FieldError } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import {
  AppBrand,
  DataTable,
  type AuthUIClassNames,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../appearance.js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import type { AdminOrganization } from "../../admin/schema.js";
import { AdminOrganizationForm } from "../admin-organization-form/react.js";
import { organizationFormCopy } from "../admin-organization-form/index.js";
import { ProjectCardList } from "../project-card-list.js";
import {
  useAuth,
  useSession,
  type KrakstackAuthLocale,
} from "../auth-provider/react.js";
import { assetUrl } from "../utils.js";
import {
  adminOrganizationsBehaviours,
  adminOrganizationsLayers,
  adminOrganizationsMessages,
  adminOrganizationsOptions,
  canDeleteOrganization,
  memberItems,
  organizationDeleteDescription,
  organizationDisplay,
  organizationSearch,
  organizationTableResult,
  organizationType,
  organizationTypeOptions,
  type AdminOrganizationsMessages,
} from "./index.js";
import {
  AdminOrganizationsMessage as Message,
  type AdminOrganizationsTableProps as SharedProps,
} from "./schema.js";

export {
  adminOrganizationsMessages,
  type AdminOrganizationsMessages,
} from "./index.js";

export type AdminOrganizationsTableProps = SharedProps & {
  onSearchChange?: (search: QueryType) => void;
};

const TableModel = React.component(adminOrganizationsOptions)
  .make(adminOrganizationsBehaviours)
  .pipe(Component.provide(adminOrganizationsLayers));

export type AdminOrganizationsTableReactProps = AdminOrganizationsTableProps & {
  classNames?: NonNullable<AuthUIClassNames["table"]>["classNames"];
};

export const AdminOrganizationsTable = (props: AdminOrganizationsTableReactProps) => {
  const auth = useAuth();
  const locale = auth?.locale ?? "en";
  const baseUrl = auth?.baseUrl;
  const session = AsyncResult.getOrElse(useSession(), () => null);
  const actorUserId = session?.user.id;
  const projectId = auth?.projectId;
  return <ScopedTable key={JSON.stringify([baseUrl, projectId, actorUserId])} {...props} scope={{ baseUrl, projectId, actorUserId, locale }} />;
};

const ScopedTable = ({ onSearchChange, scope, classNames, ...props }: AdminOrganizationsTableReactProps & {
  scope: Pick<typeof adminOrganizationsOptions.props.Type, "baseUrl" | "projectId" | "actorUserId"> & { locale: KrakstackAuthLocale };
}) => {
  const { locale, baseUrl, actorUserId } = scope;
  const m = adminOrganizationsMessages(locale, props.messages);
  const { model, queries, send } = React.useView(
    TableModel,
    { ...props, ...scope },
    {
      onEmit: (event) => onSearchChange?.(event.search),
    },
  );
  const { organizations, total, error, isLoading } = organizationTableResult(
    queries?.organizations ?? AsyncResult.initial(),
    m,
  );
  const sendMemberAction = (
    input: Omit<
      Extract<typeof Message.Type, { _tag: "MemberActionRequested" }>,
      "_tag"
    >,
  ) => send(Message.MemberActionRequested(input));

  return (
    <div className="flex flex-col gap-4">
      {error && <FieldError>{error}</FieldError>}
      {model.impersonationErrors.includes("impersonate") && (
        <FieldError>{m.organization_impersonate_member_error}</FieldError>
      )}
      {model.impersonationErrors.includes("impersonate-as-organization") && (
        <FieldError>
          {m.organization_impersonate_member_as_organization_error}
        </FieldError>
      )}
      <DataTable
        {...(props.className === undefined ? {} : { className: props.className })}
        {...(classNames === undefined ? {} : { classNames })}
        initialState={{ columnVisibility: { projects: false } }}
        columnDefs={organizationColumns(
          m,
          locale,
          baseUrl,
          sendMemberAction,
          actorUserId,
          model.impersonationPending,
        )}
        rowData={organizations}
        features={{
          columnVisibility: true,
          export: { baseName: "organizations" },
          gallery: false,
          pagination: { mode: "server", rowCount: total },
          refresh: () => send(Message.Refreshed()),
          rowActions: {
            items: [
              {
                name: m.organization_action_edit,
                icon: <Pencil className="size-4" />,
                onClick: (organization) =>
                  send(Message.EditRequested({ organization })),
              },
              {
                name: m.organization_action_delete,
                icon: <Trash2 className="size-4" />,
                variant: "destructive",
                onClick: (organization) =>
                  send(Message.DeleteRequested({ organization })),
                visible: (organization) => canDeleteOrganization(organization),
              },
            ],
          },
        }}
        state={organizationSearch(model, props.search)}
        onStateChange={({ page, pageSize, globalFilter, sort, filters }) =>
          send(
            Message.SearchChanged({
              search: Schema.decodeSync(Query)({
                page,
                pageSize,
                globalFilter,
                sort,
                filters,
              }),
            }),
          )
        }
        status={{ loading: isLoading }}
      />
      {model.editing && (
        <Dialog
          open
          onOpenChange={(open) => !open && send(Message.EditClosed())}
        >
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {
                  organizationFormCopy({ organization: model.editing, locale })
                    .title
                }
              </DialogTitle>
              <DialogDescription>
                {
                  organizationFormCopy({ organization: model.editing, locale })
                    .description
                }
              </DialogDescription>
            </DialogHeader>
            <AdminOrganizationForm
              organization={model.editing}
              onSubmit={() => send(Message.EditSaved())}
            />
          </DialogContent>
        </Dialog>
      )}
      {model.deleting && (
        <AlertDialog
          open
          onOpenChange={(open) => !open && send(Message.DeleteClosed())}
        >
          <AlertDialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
            <AlertDialogHeader>
              <AlertDialogTitle>{m.organization_delete_title}</AlertDialogTitle>
              <AlertDialogDescription>
                {organizationDeleteDescription(model.deleting, m)}
              </AlertDialogDescription>
            </AlertDialogHeader>
            {model.deleting.projects?.length ? (
              <section className="space-y-2">
                <h3 className="text-muted-foreground text-xs font-medium">
                  {m.admin_column_projects}{" "}
                  <span className="ml-1 tabular-nums">
                    {model.deleting.projects.length}
                  </span>
                </h3>
                <ProjectCardList projects={model.deleting.projects} />
              </section>
            ) : null}
            {model.deleteError !== undefined && (
              <FieldError>
                {model.deleteError || m.organization_delete_error}
              </FieldError>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={model.deletePending}>
                {m.organization_delete_cancel}
              </AlertDialogCancel>
              <AlertDialogAction
                disabled={model.deletePending}
                onClick={(event) => {
                  event.preventDefault();
                  send(Message.DeleteConfirmed());
                }}
              >
                {m.organization_delete_confirm}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
};

const organizationColumns = (
  m: AdminOrganizationsMessages,
  locale: KrakstackAuthLocale,
  baseUrl: string | undefined,
  requestMemberAction: (
    input: Omit<
      Extract<typeof Message.Type, { _tag: "MemberActionRequested" }>,
      "_tag"
    >,
  ) => void,
  actorUserId: string | undefined,
  isImpersonating: boolean,
): DataTableColDef<AdminOrganization>[] => [
  {
    field: "name",
    headerName: m.admin_column_organization,
    cellRenderer: ({ data }) => {
      const display = organizationDisplay(data, locale, baseUrl);
      return (
        <AppBrand
          label={display.name}
          subtitle={data.slug}
          icon={Building2}
          className="min-w-56"
          {...(display.image ? { imageSrc: display.image } : {})}
        />
      );
    },
  },
  {
    field: "memberCount",
    headerName: m.admin_column_members,
    filterable: false,
    type: "list",
    typeOptions: {
      emptyLabel: "0",
      display: "icon",
      getItems: (row) => memberItems(row, m, baseUrl),
      getTotalCount: (row) => row.memberCount ?? 0,
      actionsLabel: m.admin_column_members,
      itemActions: [
        {
          name: m.organization_impersonate_member,
          icon: <UserCog className="size-4" />,
          disabled: () => isImpersonating,
          onClick: ({ item, row }) => {
            if (item.value)
              requestMemberAction({
                action: "impersonate",
                memberId: item.value,
                organizationId: row.id,
              });
          },
        },
        {
          name: m.organization_impersonate_member_as_organization,
          icon: <Building2 className="size-4" />,
          disabled: () => isImpersonating || !actorUserId,
          onClick: ({ item, row }) => {
            if (item.value)
              requestMemberAction({
                action: "impersonate-as-organization",
                memberId: item.value,
                organizationId: row.id,
              });
          },
        },
      ],
    },
  },
  {
    field: "userId",
    headerName: m.organization_type,
    filterOptions: organizationTypeOptions(m),
    filterValueGetter: ({ data }) => organizationType(data),
    cellRenderer: ({ data }) =>
      data.userId ? m.organization_type_personal : m.organization_type_standard,
  },
  {
    field: "projects",
    headerName: m.admin_column_projects,
    filterable: false,
    type: "list",
    typeOptions: {
      emptyLabel: "-",
      getItems: (data) =>
        (data.projects ?? []).map((project) => {
          const logo = assetUrl(project.logo, baseUrl);
          return {
            label: project.name,
            value: project.id,
            icon: logo ? (
              <img alt="" className="size-full object-cover" src={logo} />
            ) : (
              initials(project.name)
            ),
          };
        }),
      display: "icon",
    },
  },
  {
    field: "createdAt",
    headerName: m.admin_column_created,
    type: "date",
    cellRenderer: ({ data }) => (
      <span className="text-muted-foreground text-sm">
        {new Date(data.createdAt).toLocaleDateString(locale)}
      </span>
    ),
  },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
