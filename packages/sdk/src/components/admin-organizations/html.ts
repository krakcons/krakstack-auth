import {
  DataTable as RegistryDataTable,
  type DataTableColumn,
  type DataTableRow,
} from "@krak-stack/registry/data-table/html";
import { Button } from "@/components/effectcn/button";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import {
  Building2,
  Pencil,
  Trash2,
  UserCog,
} from "@krak-stack/registry/lucide-effect";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { AlertDialog } from "effect/ui/kit";
import {
  AlertDialogBackdrop,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
  AlertDialogViewport,
} from "@/components/effectcn/alert-dialog";
import type { AdminOrganization } from "../../admin/schema.js";
import { organizationFormCopy } from "../admin-organization-form/index.js";
import { userPanel } from "../user-button/panel.html.js";
import {
  AdminOrganizationForm,
  ListOrganizationParents,
  SaveAdminOrganization,
} from "../admin-organization-form/html.js";
import {
  AuthProviderState,
  resolveKrakstackAuthLocale,
} from "../auth-provider/index.js";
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
  AdminOrganizationsEvent,
  AdminOrganizationsMessage as Message,
  AdminOrganizationsModelProps,
  AdminOrganizationsTablePropsSchema,
} from "./schema.js";

export {
  adminOrganizationsMessages,
  type AdminOrganizationsMessages,
} from "./index.js";
export type { AdminOrganizationsTableProps } from "./schema.js";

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
// SAFETY: The registry's built-in table commands are self-contained.
const DataTable = RegistryDataTable as DataTableWithoutRequirements<
  typeof RegistryDataTable
>;

const ViewProps = Schema.Struct({
  ...AdminOrganizationsModelProps.fields,
  projectId: Schema.optional(Schema.NullOr(Schema.String)),
  locale: Schema.Literals(["en", "fr"]),
}).annotate({ identifier: "AdminOrganizationsViewProps" });

const memberActionIcons = {
  impersonate: UserCog,
  "impersonate-as-organization": Building2,
};

const columns = (
  m: AdminOrganizationsMessages,
  pending: boolean,
  actorUserId?: string,
  organizationIds: readonly string[] = [],
): DataTableColumn[] => {
  const resource = {
    imageVariant: "square" as const,
    appearance: "resource" as const,
    fallbackIcons: Object.fromEntries(
      organizationIds.map((id) => [id, Building2]),
    ),
  };
  const itemActions = [
    {
      id: "impersonate",
      name: m.organization_impersonate_member,
      disabled: pending,
    },
    {
      id: "impersonate-as-organization",
      name: m.organization_impersonate_member_as_organization,
      disabled: pending || !actorUserId,
    },
  ];
  const members = {
    ...({
      id: "memberCount",
      headerName: m.admin_column_members,
      type: "list",
      display: "icon",
      emptyLabel: "0",
      filterable: false,
      actionsLabel: m.admin_column_members,
      itemActions,
    } satisfies DataTableColumn),
    itemActionIcons: memberActionIcons,
  };
  return [
    {
      id: "name",
      headerName: m.admin_column_organization,
      type: "reference",
      typeOptions: resource,
    },
    members,
    {
      id: "userId",
      headerName: m.organization_type,
      type: "list",
      display: "list",
      filterOptions: organizationTypeOptions(m),
    },
    {
      id: "projects",
      headerName: m.admin_column_projects,
      type: "list",
      display: "icon",
      emptyLabel: "-",
      filterable: false,
    },
    { id: "createdAt", headerName: m.admin_column_created, type: "date" },
  ];
};

const tableRow = (
  row: AdminOrganization,
  m: AdminOrganizationsMessages,
  { locale, baseUrl }: typeof ViewProps.Type,
): DataTableRow => {
  const display = organizationDisplay(row, locale, baseUrl);
  const type = organizationType(row);
  return {
    id: row.id,
    label: display.name,
    cells: {
      name: {
        label: display.name,
        description: row.slug,
        imageSrc: display.image ?? null,
      },
      memberCount: memberItems(row, m, baseUrl).map(({ value, label }) => ({
        value,
        label,
      })),
      userId: [
        {
          value: type,
          label:
            type === "personal"
              ? m.organization_type_personal
              : m.organization_type_standard,
        },
      ],
      projects: (row.projects ?? []).map(({ id, name }) => ({
        value: id,
        label: name,
      })),
      createdAt: row.createdAt.toISOString(),
    },
    actions: [
      { id: "edit", name: m.organization_action_edit, icon: Pencil },
      ...(canDeleteOrganization(row)
        ? [
            {
              id: "delete",
              name: m.organization_action_delete,
              icon: Trash2,
              variant: "destructive" as const,
            },
          ]
        : []),
    ],
  };
};

const Table = Html.component(adminOrganizationsOptions)
  .make({
    ...adminOrganizationsBehaviours,
    view: (h, model) => {
      const { locale = "en", baseUrl, actorUserId } = h.props;
      const m = adminOrganizationsMessages(locale, h.props.messages);
      const { organizations, total, error, isLoading } =
        organizationTableResult(h.queries.organizations, m);
      const errorText = (text: string) =>
        h.p
          .attr("role", "alert")
          .class("text-destructive text-sm")
          .children(text);
      return h.div.class("flex flex-col gap-4").children(
        error && errorText(error),
        model.impersonationErrors.includes("impersonate") &&
          errorText(m.organization_impersonate_member_error),
        model.impersonationErrors.includes("impersonate-as-organization") &&
          errorText(m.organization_impersonate_member_as_organization_error),
        DataTable(h, {
          props: {
            className: h.props.className,
            initialState: { columnVisibility: { projects: false } },
            label: m.admin_column_organization,
            classes: {
              // Text list cells skip the table's regular cell padding.
              cellContent: "min-w-0 wrap-anywhere [&>span.truncate]:ps-3",
            },
            columnDefs: columns(
              m,
              model.impersonationPending,
              actorUserId,
              organizations.map(({ id }) => id),
            ),
            rowData: organizations.map((row) => tableRow(row, m, { ...h.props, locale })),
            locale,
            state: organizationSearch(model, h.props.search),
            sortMode: "server",
            features: {
              columnVisibility: true,
              export: { baseName: "organizations" },
              pagination: { mode: "server", rowCount: total },
              refresh: true,
            },
            status: { loading: isLoading },
          },
          onEmit: (event) => {
            if (event._tag === "StateChanged")
              return Message.SearchChanged({ search: event.state });
            if (event._tag === "RefreshRequested") return Message.Refreshed();
            if (event._tag === "RowActionRequested") {
              const { rowId, actionId } = event;
              const organization = organizations.find(
                (row) => row.id === rowId,
              );
              if (!organization) return;
              if (actionId === "edit")
                return Message.EditRequested({ organization });
              if (
                actionId === "delete" &&
                canDeleteOrganization(organization)
              ) {
                return Message.DeleteRequested({ organization });
              }
            }
            if (event._tag === "ItemActionRequested") {
              const { rowId, columnId, itemId, actionId } = event;
              if (
                columnId === "memberCount" &&
                (actionId === "impersonate" ||
                  actionId === "impersonate-as-organization")
              ) {
                return Message.MemberActionRequested({
                  action: actionId,
                  organizationId: rowId,
                  memberId: itemId,
                });
              }
            }
          },
        }),
        model.editing &&
          userPanel(h, {
            key: `edit:${model.editing.id}`,
            ...organizationFormCopy({ organization: model.editing, locale }),
            closeLabel: organizationFormCopy({
              organization: model.editing,
              locale,
            }).close,
            close: Message.EditClosed(),
            children: AdminOrganizationForm(h, {
              key: model.editing.id,
              props: { organization: model.editing, baseUrl, locale },
              onEmit: {
                Submit: () => Message.EditSaved(),
              },
            }),
          }),
        AlertDialog(h, {
          key: "delete",
          props: { open: Boolean(model.deleting) },
          onEmit: (event) =>
            event._tag === "RequestedClose" && !model.deletePending
              ? Message.DeleteClosed()
              : undefined,
          view: (dialog) => {
            const row = model.deleting;
            return (
              (row &&
                dialog.portal(h.div)?.children(
                  AlertDialogBackdrop(h, dialog, { class: "z-50" }),
                  AlertDialogViewport(h, dialog, { class: "z-50" }).children(
                    AlertDialogPopup(h, dialog, {
                      class: "max-h-[85vh] max-w-xl overflow-y-auto",
                    }).children(
                      AlertDialogHeader(h).children(
                        AlertDialogTitle(h, dialog).children(
                          m.organization_delete_title,
                        ),
                        AlertDialogDescription(h, dialog).children(
                          organizationDeleteDescription(row, m),
                        ),
                      ),
                      Boolean(row.projects?.length) &&
                        h.section.class("space-y-2").children(
                          h.h3
                            .class("text-muted-foreground text-xs font-medium")
                            .children(
                              m.admin_column_projects,
                              " ",
                              h.span
                                .class("ml-1 tabular-nums")
                                .children(String(row.projects?.length)),
                            ),
                          h.ul.class("grid gap-2").children(
                            row.projects?.map((project) => {
                              const logo = assetUrl(project.logo, baseUrl);
                              return h.li
                                .key(project.id)
                                .class(
                                  "flex items-center gap-2 rounded-md border p-2",
                                )
                                .children(
                                  logo &&
                                    h.img
                                      .class("size-6 rounded object-cover")
                                      .attrs({ src: logo, alt: "" }),
                                  project.name,
                                );
                            }),
                          ),
                        ),
                      model.deleteError !== undefined &&
                        errorText(
                          model.deleteError || m.organization_delete_error,
                        ),
                      AlertDialogFooter(h).children(
                        Button(h, {
                          element: dialog.initialFocus(dialog.close(h.button)),
                          variant: "outline",
                          props: {
                            type: "button",
                            disabled: model.deletePending,
                          },
                        }).children(m.organization_delete_cancel),
                        Button(h, {
                          variant: "destructive",
                          props: {
                            type: "button",
                            disabled: model.deletePending,
                          },
                          onPress: Message.DeleteConfirmed(),
                        }).children(m.organization_delete_confirm),
                      ),
                    ),
                  ),
                )) ??
              h.div
            );
          },
        }),
      );
    },
  })
  .pipe(
    Component.provide([
      ListOrganizationParents.live,
      SaveAdminOrganization.live,
      ...adminOrganizationsLayers,
    ]),
  );

export const AdminOrganizationsTable = Html.component({
  name: "AdminOrganizationsTable",
  props: AdminOrganizationsTablePropsSchema,
  model: Schema.Null,
  message: AdminOrganizationsEvent,
  events: AdminOrganizationsEvent,
  reads: {
    auth: { owner: AuthProviderState, optional: true },
    locale: krakstackLocaleRead,
  },
  restore: false,
}).make({
  init: () => null,
  update: ($, event) => $.emit(event),
  view: (h) => {
    const auth = h.reads.auth;
    const session = auth && AsyncResult.getOrElse(auth.session, () => null);
    const actorUserId = session ? Redacted.value(session)?.user.id : undefined;
    return Table(h, {
      key: JSON.stringify([auth?.baseUrl, auth?.projectId, actorUserId]),
      props: {
        ...h.props,
        baseUrl: auth?.baseUrl,
        projectId: auth?.projectId,
        locale: resolveKrakstackAuthLocale(
          auth?.locale ?? h.reads.locale?.locale,
        ),
        actorUserId,
      },
      onEmit: {
        SearchChanged: (event) =>
          AdminOrganizationsEvent.SearchChanged({ search: event.search }),
      },
    });
  },
});
