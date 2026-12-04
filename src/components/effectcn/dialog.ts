// Parts from https://effectcn.com/r/dialog.json, adapted to Effect 4.2 imports.
import { X } from "@krak-stack/registry/lucide-effect";
import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Dialog } from "effect/ui/kit";
import { cn } from "@/lib/utils";

type DialogParts = Component.Headless.Parts<typeof Dialog>;
type ClassOption = { readonly class?: string };

export const DialogBackdrop = <Msg>(
  h: Html.H<Msg>,
  dialog: DialogParts,
  options: ClassOption = {},
) =>
  dialog.backdrop(
    h.div.class(
      cn(
        "fixed inset-0 bg-[color-mix(in_oklab,var(--shadow-color,black)_45%,transparent)] transition-opacity duration-200",
        "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
        options.class,
      ),
    ),
  );

export const DialogViewport = <Msg>(
  h: Html.H<Msg>,
  dialog: DialogParts,
  options: ClassOption = {},
) =>
  dialog.viewport(
    h.div.class(
      cn(
        "pointer-events-none fixed inset-0 grid place-items-center p-4",
        options.class,
      ),
    ),
  );

export const DialogPopup = <Msg>(
  h: Html.H<Msg>,
  dialog: DialogParts,
  options: ClassOption = {},
) =>
  dialog.popup(
    h.div.class(
      cn(
        "bg-popover text-foreground shadow-float pointer-events-auto relative flex max-h-full w-full max-w-[440px] flex-col gap-4 rounded-lg border p-6 text-sm outline-none",
        "transition-[opacity,scale,translate,filter] duration-200 ease-out motion-reduce:transition-none",
        "data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
        "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
        "data-[nested-dialog-open]:-translate-y-[calc(14px*var(--nested-dialogs))]",
        "data-[nested-dialog-open]:scale-[calc(1-0.05*var(--nested-dialogs))]",
        "data-[nested-dialog-open]:brightness-95",
        options.class,
      ),
    ),
  );

export const DialogHeader = <Msg>(h: Html.H<Msg>, options: ClassOption = {}) =>
  h.div.class(cn("flex flex-col gap-1.5 pe-6", options.class));

export const dialogHeaderDivider = "shrink-0 border-b border-border pb-4";

export const DialogTitle = <Msg>(h: Html.H<Msg>, dialog: DialogParts) =>
  dialog.title(
    h.h2.class(
      "m-0 border-0 p-0 text-[16px] leading-snug font-semibold tracking-tight",
    ),
  );

export const DialogDescription = <Msg>(h: Html.H<Msg>, dialog: DialogParts) =>
  dialog.description(
    h.p.class("m-0 text-[13px] leading-normal text-muted-foreground"),
  );

export const DialogCloseIcon = <Msg>(
  h: Html.H<Msg>,
  dialog: DialogParts,
  options: { readonly label: string; readonly disabled?: boolean },
) =>
  dialog
    .close(
      h.button
        .class(
          "absolute end-3.5 top-3.5 grid size-7 place-items-center rounded-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground disabled:opacity-50",
        )
        .attrs({
          type: "button",
          "aria-label": options.label,
          disabled: options.disabled ? "" : undefined,
        }),
    )
    .children(X(h, { size: 15 }));
