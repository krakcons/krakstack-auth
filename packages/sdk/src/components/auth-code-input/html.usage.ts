import { AuthCodeInput } from "@krak-stack/auth/auth-code-input/html";
import type { Html } from "effect/ui/html";

export const verificationField = (
  h: Html.H<never>,
  label: string,
  error?: string,
) => AuthCodeInput(h, { props: { name: "code", label, error } });
