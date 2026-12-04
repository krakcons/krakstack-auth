// Parts from https://effectcn.com/r/menu.json, adapted to Effect 4.2 imports.
import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Menu } from "effect/ui/kit";
import { cn } from "@/lib/utils";

type MenuParts = Component.Headless.Parts<typeof Menu>;
type ClassOption = { readonly class?: string };

export const MenuPositioner = <Msg>(
  h: Html.H<Msg>,
  menu: MenuParts,
  options: ClassOption = {},
) =>
  menu.positioner(
    h.div.class(
      cn(
        "overflow-visible border-0 bg-transparent p-0 outline-none",
        options.class,
      ),
    ),
  );

export const MenuPopup = <Msg>(
  h: Html.H<Msg>,
  menu: MenuParts,
  options: ClassOption = {},
) =>
  menu.popup(
    h.div.class(
      cn(
        "max-h-[var(--available-height)] max-w-[min(320px,var(--available-width))] min-w-[200px] origin-[var(--transform-origin)]",
        "bg-popover text-foreground shadow-float overflow-y-auto rounded-lg border p-1 text-[13px] leading-snug outline-none",
        "transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
        "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
        "data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[ending-style]:duration-100",
        "data-[instant]:transition-none",
        options.class,
      ),
    ),
  );

export const MenuItem = <Msg>(
  h: Html.H<Msg>,
  menu: MenuParts,
  options: ClassOption & {
    readonly value: string;
    readonly variant?: "default" | "destructive";
  },
) =>
  menu.item({
    element: h.div.class(
      cn(
        "text-foreground relative flex min-h-[30px] cursor-default items-center gap-2 rounded-sm px-2 whitespace-nowrap",
        "data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground no-underline outline-none select-none",
        "data-[popup-open]:bg-accent [&_svg]:text-muted-foreground data-[disabled]:opacity-45 [&_svg]:size-[15px] [&_svg]:shrink-0",
        options.variant === "destructive" &&
          "text-destructive data-[highlighted]:bg-destructive/10 data-[highlighted]:text-destructive [&_svg]:text-destructive",
        options.class,
      ),
    ),
    value: options.value,
  });

export const MenuSeparator = <Msg>(h: Html.H<Msg>, menu: MenuParts) =>
  menu.separator(h.div.class("-mx-1 my-1 h-px bg-border"));
