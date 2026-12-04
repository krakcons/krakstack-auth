import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { AuthProviderView } from "../auth-provider/view.js";
import { adminOrganizationsPreview } from "./index.preview.js";
import { AdminOrganizationsTable } from "./react.js";

const skipCookie = () => {};

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview locale={locale} signedIn>
    <AuthProviderView
      {...adminOrganizationsPreview(locale)}
      publishProjectContext={skipCookie}
    >
      <AdminOrganizationsTable />
    </AuthProviderView>
  </AuthPreview>
);
