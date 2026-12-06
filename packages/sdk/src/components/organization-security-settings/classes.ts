export const ssoCardClasses = {
  root: "w-full rounded-lg border",
  header: "flex w-full items-center gap-3 rounded-lg p-4 text-left",
  trigger:
    "hover:bg-muted/40 focus-visible:ring-ring cursor-pointer focus-visible:ring-2 focus-visible:outline-none",
  icon: "bg-background flex size-9 shrink-0 items-center justify-center rounded-full border",
  text: "min-w-0 flex-1",
  title: "block text-sm font-medium",
  description: "text-muted-foreground mt-1 block text-xs",
  chevron:
    "text-muted-foreground size-4 shrink-0 transition-transform group-data-[panel-open]:rotate-180",
  panel: "px-4 pt-3 pb-4",
} as const;
