import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { OAuthConsent } from "./react.js";
import { consentPreview } from "./index.preview.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview
    locale={locale}
    signedIn
    path={`/consent${consentPreview.search}`}
  >
    <OAuthConsent />
  </AuthPreview>
);
