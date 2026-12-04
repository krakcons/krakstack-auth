import {
  DataTable as RegistryDataTable,
  type DataTableColumn,
  type DataTableRow,
} from "@krak-stack/registry/data-table/html";
import { CopyButton } from "@krak-stack/registry/copy-button/html";
import { Button } from "@/components/effectcn/button";
import { FieldError, FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { ArrowLeft, Plus } from "@krak-stack/registry/lucide-effect";
import { Redacted } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { Field } from "effect/ui/kit";
import {
  DialogHeader,
  dialogHeaderDivider,
} from "@/components/effectcn/dialog";
import {
  apiKeyReferrers,
  apiKeyUsagePercent,
  formatApiKeyWindow,
} from "../api-key.js";
import {
  apiKeyCopy,
  apiKeyPanelBehaviours,
  apiKeyPanelOptions,
  apiKeyTarget,
  ListManagedApiKeys,
  managedApiKeyLayers,
  permissionGroups,
} from "./index.js";
import { ApiKeyPanelMessage as Message, type ApiKeySummary } from "./schema.js";

export {
  ListManagedApiKeys,
  WriteManagedApiKey,
  managedApiKeyLayers,
} from "./index.js";
export type { ApiKeyPanelProps } from "./schema.js";

// The registry widens its declaration's requirements to `any`; its built-in commands are self-contained.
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
// SAFETY: Registry's HTML table requires no externally supplied services.
const DataTable = RegistryDataTable as SelfContained<typeof RegistryDataTable>;

export const ApiKeyManagementPanel = Html.component({
  ...apiKeyPanelOptions,
  queries: {
    keys: {
      query: ListManagedApiKeys,
      args: ({ props }) => apiKeyTarget(props),
      restore: false,
      dropPrevious: true,
    },
  },
}).make({
  ...apiKeyPanelBehaviours,
  view: (h, model) => {
    const { messages: m, feedback, locale } = apiKeyCopy(h.props);
    const organization = h.props.scope === "organization";
    const { draft, screen, pending, issue, secret } = model;
    const titleId = h.props.dialogHeaderIds?.title ?? h.id("title");
    const descriptionId = h.props.dialogHeaderIds?.description;
    const editing = screen === "edit";
    const list = screen === "list";
    const created = screen === "created";
    const title = list
      ? m.user_api_keys_title()
      : created
        ? m.user_api_key_created_title()
        : editing
          ? m.user_api_key_edit_title()
          : m.user_api_key_create_title();
    const description = list
      ? organization
        ? m.user_api_keys_organization_description({
            name: h.props.organizationName ?? h.props.ownerId,
          })
        : m.user_api_keys_description()
      : created
        ? m.user_api_key_created_description()
        : editing
          ? m.user_api_key_edit_description()
          : m.user_api_key_create_description();
    const error =
      issue === "create"
        ? m.user_api_key_create_error()
        : issue === "edit"
          ? m.user_api_key_update_error()
          : issue === "delete"
            ? m.user_api_key_delete_error()
            : undefined;
    const alert = (text: string) =>
      h.p
        .class("text-destructive text-sm")
        .attr("role", "alert")
        .children(text);
    const status = (text: string) =>
      h.p
        .class("text-muted-foreground text-sm")
        .attr("role", "status")
        .children(text);
    const table = () => {
      const keys = AsyncResult.getOrElse(h.queries.keys, () => []);
      const isLoading = AsyncResult.isInitial(h.queries.keys);
      const columns: DataTableColumn[] = [
        { id: "name", headerName: m.user_api_key_name(), type: "reference" },
        {
          id: "status",
          headerName: m.user_api_key_status(),
          type: "list",
          display: "list",
        },
        {
          id: "origins",
          headerName: m.user_api_key_referrers_column(),
          type: "list",
          display: "list",
          emptyLabel: m.user_api_key_referrers_any(),
        },
        { id: "limit", headerName: m.user_api_key_rate_limit(), type: "text" },
        {
          id: "permissions",
          headerName: m.user_api_key_permissions(),
          type: "list",
          display: "list",
          emptyLabel: m.user_api_key_no_permissions(),
        },
      ];
      const limit = (key: typeof ApiKeySummary.Type) => {
        if (!key.rateLimitEnabled) return m.user_api_key_disabled();
        if (!key.rateLimitMax) return m.user_api_key_unlimited();
        const window = formatApiKeyWindow(key.rateLimitTimeWindow, {
          none: m.user_api_key_window_none(),
          windowDays: (count) => m.user_api_key_window_days({ count }),
          windowHours: (count) => m.user_api_key_window_hours({ count }),
          windowMinutes: (count) => m.user_api_key_window_minutes({ count }),
          windowSeconds: (count) => m.user_api_key_window_seconds({ count }),
        });
        return `${key.requestCount}/${key.rateLimitMax} (${apiKeyUsagePercent(key)}%) · ${window}`;
      };
      const item = (value: string) => ({ value, label: value });
      const rowData: DataTableRow[] = keys.map((key) => {
        const name = key.name ?? m.user_api_key_hidden();
        return {
          id: key.id,
          label: name,
          cells: {
            name: {
              label: name,
              description: organization
                ? key.start
                  ? m.user_api_key_starts_with({ start: key.start })
                  : m.user_api_key_hidden()
                : undefined,
            },
            status: [
              item(
                key.enabled
                  ? m.user_api_key_enabled()
                  : m.user_api_key_disabled(),
              ),
            ],
            origins: apiKeyReferrers(key.metadata).map(item),
            limit: limit(key),
            permissions: Object.entries(key.permissions ?? {}).flatMap(
              ([project, actions]) =>
                actions.map((action) => item(`${project}:${action}`)),
            ),
          },
          actions: [
            {
              id: "edit",
              name: m.user_api_key_edit_title(),
              disabled: pending,
            },
            {
              id: "delete",
              name: m.user_delete(),
              variant: "destructive",
              disabled: pending,
            },
          ],
        };
      });
      return h.div.class("min-w-0 space-y-3").children(
        AsyncResult.isFailure(h.queries.keys) &&
          alert(m.user_api_keys_load_error()),
        error && alert(error),
        model.feedback === "saved" && status(feedback.saved),
        model.feedback === "removed" && status(feedback.removed),
        DataTable(h, {
          props: {
            label: title,
            locale,
            columnDefs: columns,
            rowData,
            status: {
              loading: isLoading,
              empty: isLoading ? m.user_loading() : m.table_empty(),
            },
            features: {
              pagination: {},
              export: {
                baseName: organization
                  ? `${h.props.organizationSlug ?? h.props.ownerId}-api-keys`
                  : m.user_api_keys_export_file_name(),
              },
            },
          },
          onEmit: (event) => {
            if (pending || event._tag !== "RowActionRequested") return;
            const row = keys.find(({ id }) => id === event.rowId);
            if (!row) return;
            if (event.actionId === "edit") return Message.Edit({ row });
            if (event.actionId === "delete")
              return Message.Delete({ keyId: row.id });
          },
        }),
      );
    };
    const permissions = () => {
      const groups = permissionGroups(h.props);
      if (groups.length === 0) return;
      return h.fieldset.class("grid gap-3").children(
        h.legend
          .class("text-sm font-medium")
          .children(m.user_api_key_permissions()),
        h.p
          .class("text-muted-foreground text-sm")
          .children(m.user_api_key_permissions_description()),
        h.div.class("flex flex-wrap gap-2").children(
          Button(h, {
            props: { type: "button", disabled: pending },
            size: "sm",
            variant: "outline",
            onPress: Message.All({ value: true }),
          }).children(m.user_api_key_permissions_select_all()),
          groups.some(([, options]) =>
            options.some(({ id }) => draft.selected[id]),
          ) &&
            Button(h, {
              props: { type: "button", disabled: pending },
              size: "sm",
              variant: "outline",
              onPress: Message.All({ value: false }),
            }).children(m.user_api_key_permissions_clear_all()),
        ),
        h.div.class("divide-y overflow-hidden rounded-lg border").children(
          groups.map(([id, options]) => {
            const open = model.groups.includes(id);
            const groupPanelId = h.id(`permission-group-${id}`);
            return h.div.children(
              Button(h, {
                element: h.button.attrs({
                  "aria-expanded": open ? "true" : "false",
                  "aria-controls": groupPanelId,
                }),
                props: { type: "button" },
                variant: "ghost",
                class: "w-full justify-between px-4",
                onPress: Message.Group({ id, open: !open }),
              }).children(
                options[0]?.groupLabel,
                h.span
                  .class("text-muted-foreground text-xs tabular-nums")
                  .children(
                    `${options.filter(({ id }) => draft.selected[id]).length}/${options.length}`,
                  ),
              ),
              h.div
                .class(
                  open ? "grid gap-3 border-t p-4 sm:grid-cols-2" : "hidden",
                )
                .attr("id", groupPanelId)
                .children(
                  options.map(({ id, label }) =>
                    h.label.class("flex items-center gap-2 text-sm").children(
                      h.input
                        .class("accent-primary")
                        .attrs({
                          type: "checkbox",
                          checked: draft.selected[id] ? "" : undefined,
                          disabled: pending ? "" : undefined,
                        })
                        .on("change", ({ checked }) =>
                          Message.Permission({ id, value: Boolean(checked) }),
                        ),
                      label,
                    ),
                  ),
                ),
            );
          }),
        ),
      );
    };
    const form = () =>
      h.form
        .class("grid gap-4")
        .attrs({ novalidate: "", "aria-busy": pending ? "true" : "false" })
        .on("submit", () => Message.Submit())
        .children(
          Field(h, {
            key: "name",
            props: { disabled: pending, invalid: issue === "name" },
            view: (field) =>
              FieldRoot(h, field).children(
                FieldLabel(h, field).children(m.user_api_key_name()),
                field.control(
                  h.input
                    .class(inputVariants())
                    .attrs({
                      name: "name",
                      required: "",
                      disabled: pending ? "" : undefined,
                    })
                    .value(draft.name)
                    .on("input", ({ value }) => Message.Name({ value })),
                ),
                issue === "name" &&
                  FieldError(h, field)?.children(feedback.invalidName),
              ),
          }),
          editing &&
            h.label.class("flex items-center gap-2 text-sm").children(
              h.input
                .class("accent-primary")
                .attrs({
                  type: "checkbox",
                  checked: draft.enabled ? "" : undefined,
                  disabled: pending ? "" : undefined,
                })
                .on("change", ({ checked }) =>
                  Message.Enabled({ value: Boolean(checked) }),
                ),
              m.user_api_key_enabled(),
            ),
          Field(h, {
            key: "referrers",
            props: {
              disabled: pending,
              invalid: issue === "referrers",
              described: true,
            },
            view: (field) =>
              FieldRoot(h, field).children(
                FieldLabel(h, field).children(m.user_api_key_referrers()),
                field.control(
                  h.textarea
                    .class(`${inputVariants()} min-h-24 py-2`)
                    .attrs({
                      name: "referrers",
                      rows: "3",
                      disabled: pending ? "" : undefined,
                      placeholder: m.user_api_key_referrers_placeholder(),
                    })
                    .value(draft.referrers)
                    .on("input", ({ value }) => Message.Referrers({ value })),
                ),
                field
                  .description(h.p.class("text-muted-foreground text-xs"))
                  .children(m.user_api_key_referrers_description()),
                issue === "referrers" &&
                  FieldError(h, field)?.children(
                    m.user_api_key_referrers_error({
                      referrer: model.invalidReferrer ?? "",
                    }),
                  ),
              ),
          }),
          permissions(),
          error && alert(error),
          Button(h, {
            props: { type: "submit", disabled: pending },
            loading: pending,
          }).children(editing ? feedback.save : m.user_api_key_create_title()),
        );
    return h.section
      .class("grid min-w-0 gap-4")
      .attr("aria-labelledby", descriptionId ? undefined : titleId)
      .children(
        DialogHeader(h, { class: dialogHeaderDivider }).children(
          !list &&
            Button(h, {
              props: { type: "button", disabled: pending },
              variant: "link",
              class: "w-fit p-0",
              onPress: Message.Back(),
            }).children(ArrowLeft(h, { size: 16 }), m.user_api_key_back()),
          h.h2
            .class("text-xl font-semibold")
            .attr("id", titleId)
            .children(title),
          h.p
            .attr("id", descriptionId)
            .class("text-muted-foreground text-sm")
            .children(description),
          list &&
            Button(h, {
              props: { type: "button", disabled: pending },
              class: "w-fit",
              onPress: Message.Create(),
            }).children(Plus(h, { size: 16 }), m.user_api_key_create_title()),
        ),
        list
          ? table()
          : created && secret
            ? h.div.class("grid gap-2").children(
                h.div
                  .class(
                    "bg-muted/50 flex min-w-0 items-center gap-3 rounded-md border px-3 py-2",
                  )
                  .children(
                    h.code
                      .class(
                        "min-w-0 flex-1 overflow-x-auto text-sm whitespace-nowrap",
                      )
                      .children(Redacted.value(secret)),
                    CopyButton(h, {
                      props: {
                        value: secret,
                        locale,
                        variant: "ghost",
                        className: "shrink-0",
                        messages: {
                          [locale]: {
                            copy: m.user_api_key_copy(),
                            copied: m.user_api_key_copied(),
                            copyFailed: feedback.copyFailed,
                          },
                        },
                      },
                    }),
                  ),
              )
            : form(),
      );
  },
});

export const ApiKeyManagementPanelLive = ApiKeyManagementPanel.pipe(
  Component.provide([...managedApiKeyLayers]),
);
