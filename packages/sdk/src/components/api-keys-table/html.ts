import {
  DataTable as RegistryDataTable,
  type DataTableRow,
} from "@krak-stack/registry/data-table/html";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { ListManagedApiKeys } from "../api-key-management/index.js";
import {
  apiKeysTableBehaviours,
  apiKeysTableOptions,
  apiKeysTableRefreshLayer,
  apiKeysTableViewData,
} from "./index.js";
import {
  ApiKeysTableEvent as Event,
  ApiKeysTableMessage as Message,
} from "./schema.js";

export type { ApiKeysTableProps } from "./schema.js";
export { ApiKeysTableEvent } from "./schema.js";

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

export const ApiKeysTable = Html.component({
  ...apiKeysTableOptions,
  reads: { locale: krakstackLocaleRead },
})
  .make({
    ...apiKeysTableBehaviours,
    view: (h) => {
      const props = {
        ...h.props,
        locale: h.props.locale ?? h.reads.locale?.locale,
      };
      const copy = apiKeysTableViewData(props);
      const keys = AsyncResult.getOrElse(h.queries.keys, () => []);
      const loading = AsyncResult.isInitial(h.queries.keys);
      return h.div.class("min-w-0 space-y-3").children(
        AsyncResult.isFailure(h.queries.keys) &&
          h.p
            .class("text-destructive text-sm")
            .attr("role", "alert")
            .children(copy.error),
        DataTable(h, {
          props: {
            label: copy.label,
            locale: copy.locale,
            columnDefs: [
              { id: "name", headerName: copy.headers.name, type: "reference" },
              {
                id: "status",
                headerName: copy.headers.status,
                type: "list",
                display: "list",
              },
              {
                id: "origins",
                headerName: copy.headers.origins,
                type: "list",
                display: "list",
                emptyLabel: copy.emptyOrigins,
              },
              { id: "limit", headerName: copy.headers.limit, type: "text" },
              {
                id: "permissions",
                headerName: copy.headers.permissions,
                type: "list",
                display: "list",
                emptyLabel: copy.emptyPermissions,
              },
            ],
            rowData: keys.map((key): DataTableRow => {
              const row = copy.row(key);
              return {
                id: key.id,
                label: row.name,
                cells: {
                  name: { label: row.name, description: row.description },
                  status: [{ value: row.status, label: row.status }],
                  origins: row.origins,
                  limit: row.limit,
                  permissions: row.permissions,
                },
                actions: [
                  ...(props.canEdit
                    ? [{ id: "edit", name: copy.edit, disabled: props.pending }]
                    : []),
                  ...(props.canDelete
                    ? [
                        {
                          id: "delete",
                          name: copy.delete,
                          disabled: props.pending,
                          variant: "destructive" as const,
                        },
                      ]
                    : []),
                ],
              };
            }),
            status: { loading, empty: loading ? copy.loading : copy.empty },
            features: { pagination: {}, export: { baseName: copy.exportName } },
          },
          onEmit: (event) => {
            if (event._tag !== "RowActionRequested") return;
            const row = keys.find(({ id }) => id === event.rowId);
            if (!row) return;
            if (event.actionId === "edit")
              return Message.Requested({ event: Event.Edit({ row }) });
            if (event.actionId === "delete")
              return Message.Requested({
                event: Event.Delete({ keyId: row.id }),
              });
          },
        }),
      );
    },
  })
  .pipe(Component.provide(apiKeysTableRefreshLayer));

export const ApiKeysTableLive = ApiKeysTable.pipe(
  Component.provide(ListManagedApiKeys.live),
);
