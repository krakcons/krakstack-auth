import { PasswordField } from "@krak-stack/auth/password-field/html";
import type { Html } from "effect/ui/html";

export const passwordInput = (h: Html.H<never>, label: string) =>
  PasswordField(h, {
    props: {
      name: "password",
      autoComplete: "new-password",
      label,
      required: true,
    },
  });
