import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { AdminOrganizationsTable } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview locale={locale} signedIn>
    <AdminOrganizationsTable />
  </AuthPreview>
);
