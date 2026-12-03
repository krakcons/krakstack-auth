import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { OAuthConsent } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview
    locale={locale}
    signedIn
    path="/consent?client_id=demo-client&scope=openid+profile&sig=demo-only"
  >
    <OAuthConsent />
  </AuthPreview>
);
