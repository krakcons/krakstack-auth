import { PasswordInput } from "@krak-stack/auth/password-input/react";

export const Example = ({ label }: { label: string }) => (
  <PasswordInput name="password" autoComplete="new-password" label={label} required />
);
