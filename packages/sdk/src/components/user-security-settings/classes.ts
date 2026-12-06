export const securitySectionClasses = {
  root: "min-w-0 rounded-lg border",
  trigger:
    "group hover:bg-muted/40 focus-visible:ring-ring flex w-full items-center gap-3 rounded-lg p-4 text-start focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50",
  chevron:
    "text-muted-foreground size-4 shrink-0 transition-transform group-data-[panel-open]:rotate-180",
  panel: "px-4 pt-3 pb-4",
  content: "grid gap-3",
} as const;
