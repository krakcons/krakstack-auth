import { PermissionsInput } from "@krak-stack/registry/permissions-input/html";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Button } from "@/components/effectcn/button";
import { CheckboxIndicator, CheckboxRoot } from "@/components/effectcn/checkbox";
import { FieldError, FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { Checkbox, Field } from "effect/ui/kit";
import { managedApiKeyLayers, permissionGroups } from "../api-key-management/index.js";
import { apiKeyFormBehaviours, apiKeyFormCopy, apiKeyFormOptions } from "./index.js";
import { ApiKeyFormMessage as Message } from "./schema.js";

export { ApiKeyFormEvent } from "./schema.js";
export type { ApiKeyFormProps } from "./schema.js";

/** Key the component by target and key ID; the host owns the submitted secret. */
export const ApiKeyForm = Html.component({
  ...apiKeyFormOptions,
  reads: { locale: krakstackLocaleRead },
}).make({
  ...apiKeyFormBehaviours,
  view: (h, model) => {
    const props = { ...h.props, locale: h.props.locale ?? h.reads.locale?.locale };
    const copy = apiKeyFormCopy(props);
    const { draft, pending, completed, issue } = model;
    const disabled = pending || completed;
    return h.form
      .class("grid gap-4")
      .attrs({ novalidate: "", "aria-busy": pending ? "true" : "false" })
      .on("submit", () => Message.Submit())
      .children(
        Field(h, {
          key: "name",
          props: { disabled, invalid: issue === "name" },
          view: (field) =>
            FieldRoot(h, field).children(
              FieldLabel(h, field).children(copy.name),
              field.control(
                h.input
                  .class(inputVariants())
                  .attrs({ name: "name", required: "", disabled: disabled ? "" : undefined })
                  .value(draft.name)
                  .on("input", ({ value }) => Message.Name({ value })),
              ),
              issue === "name" && FieldError(h, field)?.children(copy.invalidName),
            ),
        }),
        Boolean(props.keyData) &&
          Checkbox(h, {
            props: { checked: draft.enabled, disabled },
            onEmit: { Toggled: ({ checked }) => Message.Enabled({ value: checked }) },
            view: (checkbox) =>
              h.label
                .class("flex items-center gap-2 text-sm")
                .children(
                  CheckboxRoot(h, checkbox).children(CheckboxIndicator(h, checkbox)),
                  copy.enabled,
                ),
          }),
        Field(h, {
          key: "referrers",
          props: { disabled, invalid: issue === "referrers", described: true },
          view: (field) =>
            FieldRoot(h, field).children(
              FieldLabel(h, field).children(copy.referrers),
              field.control(
                h.textarea
                  .class(`${inputVariants()} min-h-24 py-2`)
                  .attrs({
                    name: "referrers",
                    rows: "3",
                    disabled: disabled ? "" : undefined,
                    placeholder: copy.referrersPlaceholder,
                  })
                  .value(draft.referrers)
                  .on("input", ({ value }) => Message.Referrers({ value })),
              ),
              field
                .description(h.p.class("text-muted-foreground text-xs"))
                .children(copy.referrersDescription),
              issue === "referrers" &&
                FieldError(h, field)?.children(copy.invalidReferrer(model.invalidReferrer ?? "")),
            ),
        }),
        PermissionsInput(h, {
          props: {
            title: copy.permissions,
            description: copy.permissionsDescription,
            selectAllLabel: copy.selectAll,
            clearAllLabel: copy.clearAll,
            groups: permissionGroups(props),
            selected: draft.selected,
            disabled,
          },
          onEmit: { Changed: ({ ids, checked }) => Message.Permissions({ ids, checked }) },
        }),
        (issue === "create" || issue === "edit") &&
          h.p
            .class("text-destructive text-sm")
            .attr("role", "alert")
            .children(issue === "create" ? copy.createError : copy.editError),
        Button(h, { props: { type: "submit", disabled }, loading: pending }).children(copy.submit),
      );
  },
});

export const ApiKeyFormLive = ApiKeyForm.pipe(Component.provide(managedApiKeyLayers));
