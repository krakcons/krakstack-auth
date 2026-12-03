import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { OrganizationSwitcher } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview locale={locale} signedIn>
    <OrganizationSwitcher className="max-w-xs" />
  </AuthPreview>
);
