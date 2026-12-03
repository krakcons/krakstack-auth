import { AuthCodeInput } from "@krak-stack/auth/auth-code-input/react";

export const VerificationField = ({
  label,
  error,
}: {
  label: string;
  error?: string;
}) => <AuthCodeInput name="code" label={label} error={error} />;
