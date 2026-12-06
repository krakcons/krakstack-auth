import { Button } from "@/components/effectcn/button";
import {
  ComboboxButton,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxPopup,
  ComboboxPositioner,
  ComboboxSearchInput,
} from "@/components/effectcn/combobox";
import { FieldError, FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { FileInput } from "@krak-stack/registry/file-input/html";
import { Redacted } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { Combobox, Field } from "effect/ui/kit";
import { organizationFormClasses as classes } from "./classes.js";
import {
  AdminOrganizationFormMessage as Message,
  ListOrganizationParents,
  SaveAdminOrganization,
  adminOrganizationFormBehaviours,
  adminOrganizationFormLayers,
  adminOrganizationFormOptions,
  noParentOrganization,
  organizationFormCopy,
  organizationFormDefaults,
  organizationFormSubmission,
  organizationParentOptions,
} from "./index.js";

export type { AdminOrganizationFormProps } from "./schema.js";
export {
  ListOrganizationParents,
  SaveAdminOrganization,
  Message as AdminOrganizationFormMessage,
};

export const AdminOrganizationForm = Html.component({
  ...adminOrganizationFormOptions,
  reads: { locale: krakstackLocaleRead },
}).make({
  ...adminOrganizationFormBehaviours,
  view: (h, model) => {
    const m = organizationFormCopy(h.props, h.reads.locale?.locale);
    const defaults = organizationFormDefaults(h.props);
    const parents = AsyncResult.getOrElse(h.queries.parents, () => []);
    const items = organizationParentOptions(
      parents,
      h.props.organization,
      m.organization_parent_none,
    );
    const logo = model.logoRemoved ? undefined : (defaults.logo ?? undefined);
    const locale = h.props.locale ?? h.reads.locale?.locale ?? "en";
    const parentLabel = h.id("parent-label");

    const textField = (
      name: "name" | "slug",
      label: string,
      description?: string,
    ) => {
      const invalid =
        model.issue === (name === "name" ? "invalidName" : "invalidSlug");
      const input = h.input.class(inputVariants()).attrs({
        name,
        type: "text",
        value: defaults[name],
        required: name === "name" ? "" : undefined,
      });
      return Field(h, {
        key: name,
        props: {
          invalid,
          described: Boolean(description),
          disabled: model.pending,
        },
        view: (field) =>
          FieldRoot(h, field).children(
            FieldLabel(h, field).children(label),
            field.control(input),
            description &&
              field
                .description(h.p.class("text-muted-foreground text-xs"))
                .children(description),
            invalid &&
              FieldError(h, field)?.children(
                name === "name" ? m.invalidName : m.invalidSlug,
              ),
          ),
      });
    };

    return h.form
      .class(classes.form)
      .attrs({
        novalidate: "",
        "aria-busy": model.pending ? "true" : "false",
      })
      .on("submit", ({ fields }) => organizationFormSubmission(fields))
      .children(
        textField("name", m.field_name),
        textField("slug", m.organization_slug, m.organization_slug_description),
        h.fieldset.attrs({ disabled: model.pending ? "" : undefined }).children(
          h.label
            .class("mb-2 block text-sm font-medium")
            .attr("for", h.id("logo"))
            .children(m.organization_field_logo_url),
          FileInput(h, {
            key: `logo-${model.logoInputKey}`,
            props: {
              id: h.id("logo"),
              name: "logo",
              title: m.organization_field_logo_url,
              accept: "image/*",
              canClear: !model.pending,
              file: model.logoFile && Redacted.value(model.logoFile),
              image: {
                alt: "",
                width: 128,
                height: 96,
                src: logo,
              },
              locale,
            },
            onEmit: (event) => {
              if (model.pending) return;
              if (event._tag === "Change")
                return Message.LogoChanged({
                  file: event.file,
                });
              if (event._tag === "Clear") return Message.LogoRemoved();
            },
          }),
        ),
        Field(h, {
          key: "parent",
          props: { described: true, disabled: model.pending },
          view: (field) =>
            FieldRoot(h, field).children(
              FieldLabel(h, field)
                .attr("id", parentLabel)
                .children(m.organization_parent),
              Combobox(h, {
                props: {
                  open: model.parentOpen,
                  value: model.parentId,
                  inputValue: model.parentSearch,
                  items,
                  inputInPopup: true,
                  required: false,
                  disabled: field.disabled,
                  placeholder: m.organization_parent_none,
                  sideOffset: 4,
                },
                onEmit: {
                  RequestedOpen: () => Message.ParentOpened(),
                  RequestedClose: () => Message.ParentClosed(),
                  RequestedInputValue: ({ inputValue }) =>
                    Message.ParentSearched({
                      value: inputValue,
                    }),
                  Picked: ({ value }) =>
                    Message.ParentPicked({
                      value:
                        typeof value === "string"
                          ? value
                          : noParentOrganization,
                    }),
                  Highlighted: () => undefined,
                  Settled: () => undefined,
                },
                view: (combobox) =>
                  h.div.children(
                    ComboboxButton(h, combobox, {
                      element: field.control(h.button),
                      class: "w-full",
                    }).attr("aria-labelledby", parentLabel),
                    ComboboxPositioner(h, combobox).children(
                      ComboboxPopup(h, combobox)
                        .attr("aria-labelledby", parentLabel)
                        .children(
                          ComboboxSearchInput(
                            h,
                            combobox,
                            m.organization_parent_search,
                          ),
                          ComboboxEmpty(h, combobox).children(
                            m.organization_parent_empty,
                          ),
                          ComboboxList(h, combobox).children(
                            combobox.items.map(({ label, value }) =>
                              ComboboxItem(h, combobox, value).children(
                                label,
                                ComboboxItemIndicator(h, combobox, value),
                              ),
                            ),
                          ),
                        ),
                    ),
                  ),
              }),
              field
                .description(h.p.class("text-muted-foreground text-xs"))
                .children(m.organization_parent_description),
            ),
        }),
        model.issue === "saveFailed" &&
          h.p
            .class("text-destructive text-sm")
            .attr("role", "alert")
            .children(m.saveError),
        Button(h, {
          props: { type: "submit" },
          loading: model.pending,
        }).children(m.form_submit),
      );
  },
});

export const AdminOrganizationFormLive = AdminOrganizationForm.pipe(
  Component.provide(adminOrganizationFormLayers),
);
