import { PasswordInput } from "@krak-stack/auth/password-input/html";
import type { Html } from "effect/ui/html";

export const passwordInput = (h: Html.H<never>, label: string) =>
  PasswordInput(h, {
    props: {
      name: "password",
      autoComplete: "new-password",
      label,
      required: true,
    },
  });
