// Parts from https://effectcn.com/r/alert-dialog.json, adapted to Effect 4.2 imports.
import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Dialog } from "effect/ui/kit";
import { cn } from "@/lib/utils";

// Effect UI 4.2's AlertDialog reuses the Dialog parts.
type Parts = Pick<
  Component.Headless.Parts<typeof Dialog>,
  "backdrop" | "viewport" | "popup" | "title" | "description"
>;
type ClassOption = { readonly class?: string };

export const AlertDialogBackdrop = <Msg>(
  h: Html.H<Msg>,
  dialog: Parts,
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

export const AlertDialogViewport = <Msg>(
  h: Html.H<Msg>,
  dialog: Parts,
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

export const AlertDialogPopup = <Msg>(
  h: Html.H<Msg>,
  dialog: Parts,
  options: ClassOption = {},
) =>
  dialog.popup(
    h.div.class(
      cn(
        "bg-popover text-foreground shadow-float pointer-events-auto relative flex max-h-full w-full max-w-[440px] flex-col gap-4 rounded-lg border p-6 text-sm outline-none",
        "transition-[opacity,scale] duration-200 ease-out motion-reduce:transition-none",
        "data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
        "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
        options.class,
      ),
    ),
  );

export const AlertDialogHeader = <Msg>(h: Html.H<Msg>) =>
  h.div.class("flex flex-col gap-1.5");

export const AlertDialogTitle = <Msg>(h: Html.H<Msg>, dialog: Parts) =>
  dialog.title(
    h.h2.class(
      "m-0 border-0 p-0 text-[16px] leading-snug font-semibold tracking-tight",
    ),
  );

export const AlertDialogDescription = <Msg>(h: Html.H<Msg>, dialog: Parts) =>
  dialog.description(
    h.p.class(
      "m-0 text-[13px] leading-normal text-muted-foreground [&_code]:rounded-xs [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-foreground",
    ),
  );

export const AlertDialogFooter = <Msg>(h: Html.H<Msg>) =>
  h.div.class("flex flex-wrap items-center justify-end gap-2");
