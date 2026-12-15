import { useRef } from "react";
import { PhoneNumberInput } from "@krak-stack/registry/phone-number-input/react";
import type { ContactPhoneDraft, ContactPhoneFieldProps } from "./phone.js";

export const ContactPhoneField = ({
  draft,
  onChange,
  ...props
}: ContactPhoneFieldProps & {
  onChange: (draft: ContactPhoneDraft) => void;
}) => {
  const changedCountry = useRef<ContactPhoneDraft["country"] | undefined>(
    undefined,
  );
  return (
    <PhoneNumberInput
      {...props}
      value={draft.value}
      country={draft.country}
      withExtension
      onCountryChange={(next) => {
        changedCountry.current = next;
      }}
      onValueChange={(value, details) => {
        const country = changedCountry.current ?? draft.country;
        changedCountry.current = undefined;
        onChange({ value, country, details });
      }}
    />
  );
};
