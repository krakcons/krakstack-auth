import {
  AuthPreview,
  type AuthPreviewProps,
  previewOrganizationId,
} from "../auth-preview.fixture.js";
import { MemberRequired } from "./react.js";
import { m } from "@/paraglide/messages";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview locale={locale} signedIn>
    <MemberRequired organizationId={previewOrganizationId}>
      <p>{m.component_docs_demo_member({}, { locale })}</p>
    </MemberRequired>
  </AuthPreview>
);
