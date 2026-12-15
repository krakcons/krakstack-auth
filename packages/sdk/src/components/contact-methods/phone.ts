import { Schema } from "effect";
import {
  getCountries,
  parsePhoneNumberFromString,
} from "libphonenumber-js/max";

export const ContactPhoneDraft = Schema.Struct({
  value: Schema.String,
  country: Schema.Literals(getCountries()),
  details: Schema.NullOr(
    Schema.Struct({
      e164: Schema.String,
      extension: Schema.NullOr(Schema.String),
    }).annotate({ identifier: "ContactPhoneDetails" }),
  ),
}).annotate({ identifier: "ContactPhoneDraft" });
export type ContactPhoneDraft = typeof ContactPhoneDraft.Type;

export const contactPhoneDraft = (
  number: string,
  extension: string,
): ContactPhoneDraft => {
  const value = number && extension ? `${number} ext. ${extension}` : number;
  const parsed = parsePhoneNumberFromString(value, {
    defaultCountry: "CA",
    extract: false,
  });
  // Match the input's blur formatting without changing the saved number.
  return {
    value: parsed?.isValid() ? parsed.formatInternational() : value,
    country: parsed?.country ?? "CA",
    details: null,
  };
};

export const invalidContactPhone = (draft: ContactPhoneDraft) =>
  draft.value !== "" && draft.details === null;

export type ContactPhoneFieldProps = {
  draft: ContactPhoneDraft;
  label: string;
  locale: string;
  disabled: boolean;
};
