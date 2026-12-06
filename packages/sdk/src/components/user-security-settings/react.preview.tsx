import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { AccountPreview } from "../user-profile-form/react.preview.js";

export const Preview = (props: AuthPreviewProps) => <AccountPreview {...props} example="security" />;
