export const organizationSwitcherClasses = {
  trigger:
    "w-full justify-between gap-2 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-start group-data-[collapsible=icon]:p-0!",
  defaultTriggerSize: "h-11 px-1! py-0!",
  triggerBadge: "pointer-events-none absolute -top-1 -right-1 z-10",
  triggerIndicator:
    "text-muted-foreground size-4 shrink-0 group-data-[collapsible=icon]:hidden",
  menu: "w-64 max-w-[min(calc(100vw-1rem),var(--available-width,100vw))] min-w-0 rounded-lg",
  scrollOrganizationList: "max-h-64 overflow-y-auto overscroll-contain",
  brand: {
    trigger:
      "min-w-0 flex-1 p-0! text-start group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:justify-start",
    header: "px-1 py-1.5 text-start text-sm",
    item: "w-full text-start",
    itemVisual: "size-7",
  },
};
