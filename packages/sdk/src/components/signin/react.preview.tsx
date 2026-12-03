import {
  AuthPreview,
  type AuthPreviewProps,
  previewEmail,
} from "../auth-preview.fixture.js";
import { Signin } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview
    locale={locale}
    path={`/sign-in?login_hint=${previewEmail}`}
    google
  >
    <Signin sso />
  </AuthPreview>
);
