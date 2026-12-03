import {
  AuthPreview,
  type AuthPreviewProps,
  previewEmail,
} from "../auth-preview.fixture.js";
import { VerifyEmail } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview
    locale={locale}
    path={`/verify-email?login_hint=${previewEmail}`}
  >
    <VerifyEmail />
  </AuthPreview>
);
