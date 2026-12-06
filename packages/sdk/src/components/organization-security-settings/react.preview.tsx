import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { OrganizationSecuritySettings } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview locale={locale} signedIn>
    <OrganizationSecuritySettings />
  </AuthPreview>
);
