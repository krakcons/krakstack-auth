import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import {
  twoFactorPreviewBaseUrl,
  twoFactorPreviewPath,
} from "./index.preview.js";
import { TwoFactor } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview locale={locale} path={twoFactorPreviewPath}>
    <TwoFactor baseUrl={twoFactorPreviewBaseUrl} locale={locale} />
  </AuthPreview>
);
