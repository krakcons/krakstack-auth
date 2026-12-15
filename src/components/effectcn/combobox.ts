// Parts from https://effectcn.com/r/combobox.json, adapted to Effect 4.2 imports.
import { ChevronsUpDown, Search, X } from "@krak-stack/registry/lucide-effect";
import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Combobox } from "effect/ui/kit";
import { cn } from "@/lib/utils";

type Parts = Component.Headless.Parts<typeof Combobox>;
type ClassOption = { readonly class?: string };

export const ComboboxButton = <Msg>(
  h: Html.H<Msg>,
  combobox: Parts,
  options: ClassOption & {
    readonly element?: ReturnType<Html.H<Msg>["button"]["class"]>;
  } = {},
) =>
  combobox
    .trigger(
      (options.element ?? h.button).class(
        cn(
          "border-input bg-background text-foreground inline-flex h-8.5 w-56 items-center justify-between gap-2 rounded-md border pr-2 pl-3 text-start text-[13px] whitespace-nowrap shadow-sm select-none",
          "hover:bg-accent data-[popup-open]:bg-accent transition-colors duration-150 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
          options.class,
        ),
      ),
    )
    .children(
      combobox.value(
        h.span.class(
          "min-w-0 truncate data-[placeholder]:text-muted-foreground",
        ),
      ),
      combobox
        .icon(
          h.span.class(
            "grid shrink-0 place-items-center text-muted-foreground",
          ),
        )
        .children(ChevronsUpDown(h, { size: 14 })),
    );

export const ComboboxClear = <Msg>(
  h: Html.H<Msg>,
  combobox: Parts,
  options: ClassOption = {},
) =>
  combobox.clear({
    element: h.button.class(
      cn(
        "text-muted-foreground hover:bg-accent grid size-6 shrink-0 place-items-center rounded-sm",
        options.class,
      ),
    ),
  })?.children(X(h, { size: 14 }));

export const ComboboxPositioner = <Msg>(h: Html.H<Msg>, combobox: Parts) =>
  combobox.positioner(h.div.class("outline-none"));

export const ComboboxPopup = <Msg>(h: Html.H<Msg>, combobox: Parts) =>
  combobox.popup(
    h.div.class(
      "box-border flex max-h-[min(var(--available-height),20rem)] w-[var(--anchor-width)] min-w-48 max-w-[var(--available-width)] flex-col overflow-hidden rounded-lg border bg-popover text-[13px] text-foreground shadow-float outline-none origin-[var(--transform-origin)] transition-[opacity,scale] duration-150 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
    ),
  );

export const ComboboxSearchInput = <Msg>(
  h: Html.H<Msg>,
  combobox: Parts,
  placeholder: string,
) =>
  combobox
    .inputGroup(
      h.div.class(
        "flex shrink-0 items-center border-b pl-3 text-muted-foreground",
      ),
    )
    .children(
      Search(h, { size: 14 }),
      combobox.input(
        h.input
          .attrs({ placeholder, "aria-label": placeholder })
          .class(
            "h-9 min-w-0 flex-1 bg-transparent px-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground",
          ),
      ),
    );

export const ComboboxList = <Msg>(h: Html.H<Msg>, combobox: Parts) =>
  combobox.list(
    h.div.class(
      "min-h-0 flex-1 scroll-py-1 overflow-y-auto p-1 outline-none data-[empty]:p-0",
    ),
  );

export const ComboboxEmpty = <Msg>(h: Html.H<Msg>, combobox: Parts) =>
  combobox.empty(
    h.div.class("px-3 py-5 text-center text-muted-foreground empty:hidden"),
  );

export const ComboboxItem = <Msg>(
  h: Html.H<Msg>,
  combobox: Parts,
  value: string,
) =>
  combobox.item({
    element: h.div.class(
      "flex min-h-7.5 cursor-default items-center justify-between gap-2 rounded-sm px-2 py-1 leading-snug select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[selected]:font-medium data-[disabled]:text-muted-foreground data-[disabled]:opacity-60",
    ),
    value,
  });

export const ComboboxItemIndicator = <Msg>(
  h: Html.H<Msg>,
  combobox: Parts,
  value: string,
) =>
  combobox.itemIndicator({
    element: h.span.class(
      "mr-1.5 mb-0.5 ml-2.5 h-[9px] w-[5px] shrink-0 rotate-45 border-r-[1.5px] border-b-[1.5px] border-brand",
    ),
    value,
  });
