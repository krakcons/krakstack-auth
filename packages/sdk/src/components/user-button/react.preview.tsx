import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { userButtonPreviewProps } from "./index.preview.js";
import { UserButton } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview locale={locale} signedIn>
    <UserButton {...userButtonPreviewProps(locale)} />
  </AuthPreview>
);
