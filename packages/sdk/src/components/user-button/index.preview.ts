import { previewApiKeyPermissions } from "../auth-preview-data.fixture.js";
import type { UserButtonProps } from "./schema.js";

export const userButtonPreviewProps = (
  locale: "en" | "fr",
): UserButtonProps => ({
  locale,
  apiKeyPermissions: previewApiKeyPermissions,
});
