import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { mountApiKeyPreview } from "../api-key-management/html.preview.js";

export const mountPreview = (props: AuthPreviewProps) => mountApiKeyPreview({ ...props, example: "table" });
