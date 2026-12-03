import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { AdminUsersTable } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview locale={locale} signedIn>
    <AdminUsersTable />
  </AuthPreview>
);
