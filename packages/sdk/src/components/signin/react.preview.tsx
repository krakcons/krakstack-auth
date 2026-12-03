import {
  AuthPreview,
  type AuthPreviewProps,
  previewEmail,
} from "../auth-preview.fixture.js";
import { previewSwitchEmail } from "../auth-preview-data.fixture.js";
import { Signin } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <div className="grid gap-6">
    <AuthPreview
      locale={locale}
      path={`/sign-in?login_hint=${previewEmail}`}
      google
    >
      <Signin sso />
    </AuthPreview>
    <AuthPreview
      locale={locale}
      path={`/sign-in?login_hint=${previewSwitchEmail}`}
      signedIn
      google
    >
      <Signin sso />
    </AuthPreview>
  </div>
);
