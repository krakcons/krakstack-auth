export const signinClasses = {
  root: "bg-card text-card-foreground grid w-full max-w-md gap-4 rounded-xl border p-6",
  header: "grid gap-1.5",
  title: "text-3xl font-semibold",
  description: "text-muted-foreground text-sm",
  form: "flex flex-col gap-4",
  methods: "flex flex-col gap-3",
  resend: "self-start px-0",
  divider:
    "text-muted-foreground flex items-center gap-3 text-xs before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border",
  error: "text-destructive text-sm",
  lastUsedButton:
    "relative border-primary dark:border-primary dark:focus-visible:border-ring",
  lastUsed:
    "border-primary bg-background text-primary pointer-events-none absolute end-2 top-0 -translate-y-1/2 rounded-full border px-2 text-xs",
} as const;
