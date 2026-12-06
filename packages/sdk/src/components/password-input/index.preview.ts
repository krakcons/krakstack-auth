import { m } from "@/paraglide/messages";
import type { PasswordInputBaseProps } from "./schema.js";

export const passwordExamples = (locale: "en" | "fr") =>
  [
    {
      key: "current",
      props: {
        label: m.field_password({}, { locale }),
        autoComplete: "current-password",
        required: true,
        recovery: { label: m.sign_in_forgot_password({}, { locale }) },
      },
    },
    {
      key: "next",
      props: {
        label: m.reset_password_new_password({}, { locale }),
        autoComplete: "new-password",
        required: true,
      },
    },
  ] as const satisfies ReadonlyArray<{
    key: string;
    props: PasswordInputBaseProps;
  }>;

export const recoveryFeedback = (locale: "en" | "fr") =>
  m.forgot_password_title({}, { locale });
