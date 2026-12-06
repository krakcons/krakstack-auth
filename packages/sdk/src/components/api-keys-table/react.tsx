import type {
  DataTableColDef,
  DataTableRowAction,
} from "@krak-stack/registry/data-table";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { DataTable } from "../appearance.js";
import {
  apiKeyTargetKey,
  subscribeManagedApiKeyChanges,
} from "../api-key-management/index.js";
import type { ApiKeySummary } from "../api-key-management/schema.js";
import {
  apiKeysTableBehaviours,
  apiKeysTableLayers,
  apiKeysTableOptions,
  apiKeysTableViewData,
} from "./index.js";
import {
  ApiKeysTableEvent as Event,
  ApiKeysTableMessage as Message,
  type ApiKeysTableProps,
} from "./schema.js";

export type { ApiKeysTableProps } from "./schema.js";

type Props = ApiKeysTableProps & {
  onEdit?: (row: ApiKeySummary) => void;
  onDelete?: (keyId: string) => void;
  /** Change to reload the authoritative list after a host-owned mutation. */
  refreshKey?: number;
};

const TableModel = React.component(apiKeysTableOptions)
  .make(apiKeysTableBehaviours)
  .pipe(Component.provide(apiKeysTableLayers));

const ScopedTable = ({ onEdit, onDelete, refreshKey, ...props }: Props) => {
  const [scope, ownerId, baseUrl] = [props.scope, props.ownerId, props.baseUrl];
  const canEdit = props.canEdit !== false && !!onEdit;
  const canDelete = props.canDelete !== false && !!onDelete;
  const { queries, send } = React.useView(
    TableModel,
    { ...props, canEdit, canDelete },
    {
      onEmit: (event) => {
        if (event._tag === "Edit") onEdit?.(event.row);
        else onDelete?.(event.keyId);
      },
    },
  );
  const result = queries?.keys ?? AsyncResult.initial();
  const previousRefreshKey = useRef(refreshKey);
  useEffect(() => {
    if (previousRefreshKey.current === refreshKey) return;
    previousRefreshKey.current = refreshKey;
    send(Message.Refresh());
  }, [refreshKey, send]);
  // Host commands run in a separate root from this JSX table.
  useEffect(
    () =>
      subscribeManagedApiKeyChanges({ scope, ownerId, baseUrl }, () =>
        send(Message.Refresh()),
      ),
    [scope, ownerId, baseUrl, send],
  );
  const copy = apiKeysTableViewData(props);
  const columns: DataTableColDef<ApiKeySummary>[] = [
    {
      colId: "name",
      headerName: copy.headers.name,
      valueGetter: ({ data }) => copy.row(data).name,
      cellRenderer: ({ data }) => {
        const { name, description } = copy.row(data);
        return (
          <div className="min-w-0">
            <p className="truncate font-medium">{name}</p>
            {description && (
              <p className="text-muted-foreground text-sm">{description}</p>
            )}
          </div>
        );
      },
    },
    {
      colId: "status",
      headerName: copy.headers.status,
      valueGetter: ({ data }) => copy.row(data).status,
    },
    {
      colId: "origins",
      headerName: copy.headers.origins,
      type: "list",
      typeOptions: {
        emptyLabel: copy.emptyOrigins,
        getItems: (row) => copy.row(row).origins,
      },
    },
    {
      colId: "limit",
      headerName: copy.headers.limit,
      valueGetter: ({ data }) => copy.row(data).limit,
    },
    {
      colId: "permissions",
      headerName: copy.headers.permissions,
      type: "list",
      typeOptions: {
        emptyLabel: copy.emptyPermissions,
        getItems: (row) => copy.row(row).permissions,
      },
    },
  ];
  const actions: DataTableRowAction<ApiKeySummary>[] = [];
  if (canEdit)
    actions.push({
      name: copy.edit,
      icon: <Pencil />,
      visible: () => !props.pending,
      onClick: (row) => send(Message.Requested({ event: Event.Edit({ row }) })),
    });
  if (canDelete)
    actions.push({
      name: copy.delete,
      icon: <Trash2 />,
      variant: "destructive",
      visible: () => !props.pending,
      onClick: ({ id }) =>
        send(Message.Requested({ event: Event.Delete({ keyId: id }) })),
    });
  const loading = AsyncResult.isInitial(result);
  return (
    <div className="min-w-0 space-y-3">
      {AsyncResult.isFailure(result) && (
        <p role="alert" className="text-destructive text-sm">
          {copy.error}
        </p>
      )}
      <DataTable
        locale={copy.locale}
        columnDefs={columns}
        rowData={AsyncResult.getOrElse(result, () => [])}
        getRowId={({ id }) => id}
        features={{
          pagination: { mode: "client" },
          export: { baseName: copy.exportName },
          gallery: false,
          rowActions: actions.length > 0 && { items: actions },
        }}
        status={{ loading, empty: loading ? copy.loading : copy.empty }}
      />
    </div>
  );
};

export const ApiKeysTable = (props: Props) => {
  const locale = useKrakstackLocale(props.locale);
  return (
    <ScopedTable {...props} locale={locale} key={apiKeyTargetKey(props)} />
  );
};
