import { Schema } from "effect";

export const authCodeLength = 6;
export const VerificationCode = Schema.String.check(
  Schema.isPattern(new RegExp(`^\\d{${authCodeLength}}$`)),
).annotate({ identifier: "VerificationCode" });

export const AuthCodeInputPropsSchema = Schema.Struct({
  name: Schema.String,
  label: Schema.String,
  required: Schema.optional(Schema.Boolean),
  error: Schema.optional(Schema.String),
}).annotate({ identifier: "AuthCodeInputProps" });

export type AuthCodeInputProps = typeof AuthCodeInputPropsSchema.Type;
