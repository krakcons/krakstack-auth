import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { ApiKeyPreview } from "../api-key-management/react.preview.js";

export const Preview = (props: AuthPreviewProps) => <ApiKeyPreview {...props} example="table" />;
