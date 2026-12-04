import { Button } from "@/components/effectcn/button";
import { FieldError, FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { FileInput } from "@krak-stack/registry/file-input/html";
import { Check, ChevronsUpDown, X } from "@krak-stack/registry/lucide-effect";
import { Redacted } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { Combobox, Dialog, Field } from "effect/ui/kit";
import { organizationFormClasses as classes } from "./classes.js";
import {
  AdminOrganizationFormMessage as Message,
  ListOrganizationParents,
  SaveAdminOrganization,
  adminOrganizationFormBehaviours,
  adminOrganizationFormOptions,
  noParentOrganization,
  organizationFormCopy,
  organizationFormDefaults,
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
  queries: {
    parents: {
      query: ListOrganizationParents,
      args: ({ props }) => ({ baseUrl: props.baseUrl }),
    },
  },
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

    return Dialog(h, {
      props: { open: true },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => Message.Close(),
        Settled: () => undefined,
      },
      view: (dialog) => {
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
                field.control(
                  name === "name" ? dialog.initialFocus(input) : input,
                ),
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

        return (
          dialog.portal(h.div)?.children(
            dialog.backdrop(h.div.class("fixed inset-0 bg-black/50")),
            dialog
              .viewport(
                h.div.class("fixed inset-0 grid place-items-center p-4"),
              )
              .children(
                dialog
                  .popup(
                    h.div.class(
                      "bg-background text-foreground relative grid max-h-[90vh] w-full max-w-2xl gap-4 overflow-y-auto rounded-lg border p-6 shadow-lg",
                    ),
                  )
                  .children(
                    Button(h, {
                      element: dialog
                        .close(h.button)
                        .attr("aria-label", m.close),
                      props: { type: "button" },
                      variant: "ghost",
                      size: "icon-sm",
                      class: "absolute end-3 top-3",
                    }).children(X(h, { size: 16 })),
                    h.header
                      .class("grid gap-1.5 pe-8")
                      .children(
                        dialog
                          .title(h.h2.class("text-lg font-semibold"))
                          .children(m.title),
                        dialog
                          .description(
                            h.p.class("text-muted-foreground text-sm"),
                          )
                          .children(m.description),
                      ),
                    h.form
                      .class(classes.form)
                      .attrs({
                        novalidate: "",
                        "aria-busy": model.pending ? "true" : "false",
                      })
                      .on("submit", ({ fields }) =>
                        Message.Submitted({
                          fields: Redacted.make({
                            name: fields.name ?? "",
                            slug: fields.slug ?? "",
                          }),
                        }),
                      )
                      .children(
                        textField("name", m.field_name),
                        textField(
                          "slug",
                          m.organization_slug,
                          m.organization_slug_description,
                        ),
                        h.fieldset
                          .attrs({ disabled: model.pending ? "" : undefined })
                          .children(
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
                                file:
                                  model.logoFile &&
                                  Redacted.value(model.logoFile),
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
                                if (event._tag === "Clear")
                                  return Message.LogoRemoved();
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
                                    combobox
                                      .trigger(field.control(h.button))
                                      .class(
                                        `${inputVariants()} flex items-center justify-between text-start`,
                                      )
                                      .attr("aria-labelledby", parentLabel)
                                      .children(
                                        combobox.value(h.span),
                                        combobox
                                          .icon(h.span)
                                          .children(
                                            ChevronsUpDown(h, { size: 16 }),
                                          ),
                                      ),
                                    combobox
                                      .positioner(
                                        h.div.class(
                                          "overflow-visible border-0 bg-transparent p-0",
                                        ),
                                      )
                                      .children(
                                        combobox
                                          .popup(
                                            h.div.class(
                                              "bg-popover text-popover-foreground grid w-[var(--anchor-width)] gap-1 rounded-md border p-1 shadow-md",
                                            ),
                                          )
                                          .attr("aria-labelledby", parentLabel)
                                          .children(
                                            combobox.inputGroup(h.div).children(
                                              combobox.input(
                                                h.input
                                                  .class(inputVariants())
                                                  .attrs({
                                                    placeholder:
                                                      m.organization_parent_search,
                                                    "aria-label":
                                                      m.organization_parent_search,
                                                  }),
                                              ),
                                            ),
                                            combobox
                                              .empty(
                                                h.div.class(
                                                  "text-muted-foreground px-2 py-1 text-sm",
                                                ),
                                              )
                                              .children(
                                                m.organization_parent_empty,
                                              ),
                                            combobox
                                              .list(
                                                h.div.class(
                                                  "max-h-48 overflow-y-auto",
                                                ),
                                              )
                                              .children(
                                                combobox.items.map(
                                                  ({ label, value }) =>
                                                    combobox
                                                      .item({
                                                        element: h.div.class(
                                                          "data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground flex cursor-default items-center justify-between rounded-sm px-2 py-1.5 text-sm",
                                                        ),
                                                        value,
                                                      })
                                                      .children(
                                                        label,
                                                        combobox
                                                          .itemIndicator({
                                                            element: h.span,
                                                            value,
                                                          })
                                                          ?.children(
                                                            Check(h, {
                                                              size: 16,
                                                            }),
                                                          ),
                                                      ),
                                                ),
                                              ),
                                          ),
                                      ),
                                  ),
                              }),
                              field
                                .description(
                                  h.p.class("text-muted-foreground text-xs"),
                                )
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
                      ),
                  ),
              ),
          ) ?? h.div
        );
      },
    });
  },
});

export const AdminOrganizationFormLive = AdminOrganizationForm.pipe(
  Component.provide([ListOrganizationParents.live, SaveAdminOrganization.live]),
);
