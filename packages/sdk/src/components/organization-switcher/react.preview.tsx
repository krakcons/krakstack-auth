import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { OrganizationSwitcher } from "./react.js";
import { organizationSwitcherPreviewProps } from "./index.preview.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview locale={locale} signedIn organizationSwitcher>
    <OrganizationSwitcher {...organizationSwitcherPreviewProps} />
  </AuthPreview>
);
