import { previewApiKeyPermissions } from "../auth-preview-data.fixture.js";
import type { UserButtonProps } from "./schema.js";

export const userButtonPreviewProps = (
  locale: "en" | "fr",
  customizeAdmin = false,
): UserButtonProps => ({
  locale,
  apiKeyPermissions: previewApiKeyPermissions,
  adminUsers: customizeAdmin
    ? {
        menuLabel: "People",
        title: "Manage people",
        className: "preview-admin-table",
        messages: { admin_action_impersonate: "Impersonate [as volunteer]" },
      }
    : undefined,
  adminOrganizations: customizeAdmin
    ? {
        menuLabel: "Groups",
        title: "Manage groups",
        className: "preview-admin-table",
        messages: {
          organization_impersonate_member: "Impersonate [as volunteer]",
        },
      }
    : undefined,
});
