import { Schema } from "effect";
import { EmailAddress } from "../../schema.js";

export const VerifyEmailPropsSchema = Schema.Struct({
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.Literals(["en", "fr"])),
  defaultRedirectTo: Schema.optional(Schema.String),
}).annotate({ identifier: "VerifyEmailProps" });

export type VerifyEmailProps = typeof VerifyEmailPropsSchema.Type;

export const VerificationAction = Schema.Literals([
  "verify",
  "resend",
]).annotate({ identifier: "VerificationAction" });

export const VerificationFields = Schema.Struct({
  email: Schema.String,
  otp: Schema.String,
}).annotate({ identifier: "VerificationFields" });

export const VerificationEmail = EmailAddress;
