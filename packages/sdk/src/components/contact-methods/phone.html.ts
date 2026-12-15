import { Redacted } from "effect";
import type { Html } from "effect/ui/html";
import { PhoneNumberInput } from "@krak-stack/registry/phone-number-input/html";
import type { ContactPhoneDraft, ContactPhoneFieldProps } from "./phone.js";

export const contactPhoneField = <Msg>(
  h: Html.H<Msg>,
  key: string,
  { draft, ...props }: ContactPhoneFieldProps,
  change: (draft: ContactPhoneDraft) => Msg,
) =>
  PhoneNumberInput(h, {
    key,
    props: {
      ...props,
      value: draft.value,
      country: draft.country,
      withExtension: true,
    },
    onEmit: ({ value, country, details }) =>
      change({
        value: Redacted.value(value),
        country,
        details: Redacted.value(details),
      }),
  });
