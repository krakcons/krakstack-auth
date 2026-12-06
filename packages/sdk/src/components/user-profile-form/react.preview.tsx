import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { UserSecuritySettings } from "../user-security-settings/react.js";
import { UserProfileForm } from "./react.js";

type Props = AuthPreviewProps & {
  example: "profile" | "security";
};

export const AccountPreview = ({ locale, example }: Props) => (
  <AuthPreview locale={locale} signedIn>
    {example === "profile" ? (
      <UserProfileForm />
    ) : (
      <UserSecuritySettings onClose={() => {}} />
    )}
  </AuthPreview>
);

export const Preview = (props: AuthPreviewProps) => (
  <AccountPreview {...props} example="profile" />
);
