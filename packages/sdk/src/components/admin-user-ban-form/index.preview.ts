import { adminUsersPreview, adminUsersPreviewRows } from "../admin-users/index.preview.js";

export const banFormPreview = (locale: "en" | "fr") => ({
  ...adminUsersPreview(locale),
  action: "ban" as const,
  user: adminUsersPreviewRows(locale)[0],
});
