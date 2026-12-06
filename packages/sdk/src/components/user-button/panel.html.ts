import { FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { Html } from "effect/ui/html";
import { Dialog, Field } from "effect/ui/kit";
import { View } from "effect/ui";
import {
  DialogBackdrop,
  DialogCloseIcon,
  DialogDescription,
  DialogHeader,
  dialogHeaderDivider,
  DialogPopup,
  DialogTitle,
  DialogViewport,
} from "@/components/effectcn/dialog";

export const userPanel = <M, R>(
  h: Html.H<M>,
  options: (
    | {
        title: string;
        description: string;
        headerIds?: never;
      }
    | {
        title?: never;
        description?: never;
        headerIds: { title: string; description: string };
      }
  ) & {
    key?: string;
    closeLabel: string;
    close?: M;
    back?: View.Content<M, never>;
    wide?: boolean;
    children: View.Content<M, R>;
  },
) =>
  Dialog(h, {
    key: options.key,
    props: { open: true },
    onEmit: {
      RequestedOpen: () => undefined,
      RequestedClose: () => options.close,
      Settled: () => undefined,
    },
    view: (dialog) =>
      dialog.portal(h.div)?.children(
        DialogBackdrop(h, dialog, { class: "z-50" }),
        DialogViewport(h, dialog, { class: "z-50" }).children(
          DialogPopup(h, dialog, {
            class: options.wide
              ? "max-h-[90vh] max-w-6xl overflow-y-auto"
              : "max-h-[90vh] max-w-3xl overflow-y-auto",
          })
            .attrs({
              "aria-labelledby": options.headerIds?.title,
              "aria-describedby": options.headerIds?.description,
            })
            .children(
              options.close &&
                DialogCloseIcon(h, dialog, { label: options.closeLabel }),
              !options.headerIds &&
                DialogHeader(h, { class: dialogHeaderDivider }).children(
                  options.back &&
                    h.div.class("self-start").children(options.back),
                  DialogTitle(h, dialog).children(options.title),
                  DialogDescription(h, dialog).children(options.description),
                ),
              options.children,
            ),
        ),
      ) ?? View.text(""),
  });

export const userTextField = <M>(
  h: Html.H<M>,
  label: string,
  attrs: {
    name: string;
    value?: string;
    type?: string;
    autocomplete?: string;
    inputmode?: string;
    required?: string;
    readonly?: string;
  },
  options?: { onInput?: (value: string) => M; disabled?: boolean },
) =>
  Field(h, {
    key: attrs.name,
    props: { disabled: options?.disabled },
    view: (field) =>
      FieldRoot(h, field).children(
        FieldLabel(h, field).children(label),
        field.control(
          h.input
            .class(inputVariants())
            .attrs(attrs)
            .on("input", ({ value }) => options?.onInput?.(value)),
        ),
      ),
  });
