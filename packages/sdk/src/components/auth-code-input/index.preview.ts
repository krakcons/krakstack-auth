import { m } from "@/paraglide/messages";
import type { AuthCodeInputProps } from "./schema.js";

export const authCodeExamples = (locale: "en" | "fr") => {
  const label = m.verify_email_code({}, { locale });
  return [
    { key: "code", props: { name: "code", label } },
    {
      key: "invalid-code",
      props: {
        name: "invalid-code",
        label,
        error: m.two_factor_verify_error({}, { locale }),
      },
    },
  ] satisfies ReadonlyArray<{ key: string; props: AuthCodeInputProps }>;
};
