import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { OrganizationFormPreview } from "../organization-profile-form/react.preview.js";

export const Preview = (props: AuthPreviewProps) => (
  <OrganizationFormPreview {...props} mode="create" />
);
