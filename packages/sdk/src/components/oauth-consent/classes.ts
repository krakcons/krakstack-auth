import type { OAuthConsentProps } from "./schema.js";

const defaults = {
  permissions: "flex flex-col gap-2",
  permissionList: "flex flex-col gap-2",
  permission: "flex items-start gap-3 rounded-lg border px-3 py-2.5",
  permissionContent: "flex flex-col gap-0.5",
  permissionDescription: "text-muted-foreground text-xs leading-relaxed",
  notice: "text-muted-foreground mb-2 text-center text-xs",
};

export const consentClasses = (overrides?: OAuthConsentProps["classes"]) => ({
  ...defaults,
  ...overrides,
});
