import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { memberPreview } from "./index.preview.js";
import { MemberRequired } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => {
  const { organizationId, content } = memberPreview(locale);
  return (
    <AuthPreview locale={locale} signedIn>
      <MemberRequired organizationId={organizationId}>
        <p>{content}</p>
      </MemberRequired>
    </AuthPreview>
  );
};
