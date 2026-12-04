// Select parts from https://effectcn.com/r/select.json, adapted to Effect 4.2 imports.
import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Select } from "effect/ui/kit";
import { cn } from "@/lib/utils";

type SelectParts = Component.Headless.Parts<typeof Select>;
type ClassOption = { readonly class?: string };
type ItemOption = ClassOption & { readonly value: string };

export const SelectLabel = <Msg>(
  h: Html.H<Msg>,
  select: SelectParts,
  options: ClassOption = {},
) =>
  select.label(
    h.div.class(
      cn(
        "mb-1.5 cursor-default text-[13px] leading-snug font-medium",
        options.class,
      ),
    ),
  );

export const SelectTrigger = <Msg>(
  h: Html.H<Msg>,
  select: SelectParts,
  options: ClassOption = {},
) =>
  select.trigger(
    h.button
      .on("mousedown", () => undefined, { preventDefault: "always" })
      .class(
        cn(
          "border-input bg-background inline-flex items-center justify-between gap-2 rounded-md border text-start",
          "text-foreground leading-none whitespace-nowrap shadow-sm select-none",
          "hover:bg-accent data-[popup-open]:bg-accent transition-colors duration-150",
          "data-[disabled]:hover:bg-background data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
          "data-[readonly]:bg-muted data-[readonly]:cursor-default",
          "h-8.5 min-w-48 pr-2.5 pl-3 text-[13px]",
          options.class,
        ),
      ),
  );

export const SelectValue = <Msg>(h: Html.H<Msg>, select: SelectParts) =>
  select.value(
    h.span.class(
      "min-w-0 truncate leading-snug data-[placeholder]:text-muted-foreground",
    ),
  );

export const SelectIcon = <Msg>(h: Html.H<Msg>, select: SelectParts) =>
  select.icon(
    h.span.class(
      "mx-1 mb-[3px] size-[7px] shrink-0 rotate-45 border-r-[1.5px] border-b-[1.5px] border-muted-foreground",
    ),
  );

export const SelectPositioner = <Msg>(h: Html.H<Msg>, select: SelectParts) =>
  select.positioner(
    h.div.class(
      "overflow-visible border-0 bg-transparent p-0 outline-none data-[side=none]:my-2.5",
    ),
  );

export const SelectPopup = <Msg>(
  h: Html.H<Msg>,
  select: SelectParts,
  options: ClassOption = {},
) =>
  select.popup(
    h.div.class(
      cn(
        "relative box-border max-w-[var(--available-width)] min-w-[max(var(--anchor-width),10rem)] overflow-y-auto",
        "bg-popover text-foreground shadow-float rounded-lg border p-1 outline-none",
        "max-h-[min(var(--available-height),20rem)] data-[side=none]:max-h-none",
        "origin-[var(--transform-origin)] transition-[opacity,scale] duration-150",
        "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
        "not-data-[side=none]:data-[ending-style]:scale-95 not-data-[side=none]:data-[starting-style]:scale-95",
        "text-[13px] data-[side=none]:[scrollbar-width:none]",
        options.class,
      ),
    ),
  );

export const SelectItem = <Msg>(
  h: Html.H<Msg>,
  select: SelectParts,
  options: ItemOption,
) =>
  select.item({
    element: h.div
      .key(options.value)
      .class(
        cn(
          "flex min-h-7.5 cursor-default scroll-my-1 items-center gap-2 rounded-sm px-2 py-1 leading-snug outline-none",
          "data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground select-none",
          "data-[disabled]:text-muted-foreground data-[disabled]:opacity-60 data-[selected]:font-medium",
          "[&_svg]:text-muted-foreground [&_svg]:size-[15px] [&_svg]:shrink-0",
          options.class,
        ),
      ),
    value: options.value,
  });

export const SelectItemText = <Msg>(h: Html.H<Msg>, select: SelectParts) =>
  select.itemText(h.div.class("min-w-0 flex-1 whitespace-nowrap"));

export const SelectItemIndicator = <Msg>(
  h: Html.H<Msg>,
  select: SelectParts,
  options: ItemOption,
) =>
  select.itemIndicator({
    element: h.span.class(
      cn(
        "border-brand mr-1.5 mb-0.5 ml-2.5 h-[9px] w-[5px] shrink-0 rotate-45 border-r-[1.5px] border-b-[1.5px]",
        options.class,
      ),
    ),
    value: options.value,
  });
