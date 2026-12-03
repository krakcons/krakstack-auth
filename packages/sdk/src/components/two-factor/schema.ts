import { Schema } from "effect";
import { SignInResponse } from "../../auth/schema.js";
import { VerifyEmailPropsSchema } from "../verify-email/schema.js";

const TwoFactorMessages = Schema.Struct({
  title: Schema.String,
  totp: Schema.String,
  email: Schema.String,
  backup: Schema.String,
  totpCode: Schema.String,
  emailCode: Schema.String,
  backupCode: Schema.String,
  trust: Schema.String,
  submit: Schema.String,
  invalid: Schema.String,
  badCode: Schema.String,
  send: Schema.String,
  verify: Schema.String,
  sent: Schema.String,
  rateLimited: Schema.String,
  unavailable: Schema.String,
  network: Schema.String,
  useTotp: Schema.String,
  useBackup: Schema.String,
  sendEmail: Schema.String,
}).annotate({ identifier: "TwoFactorMessages" });
export type TwoFactorMessages = typeof TwoFactorMessages.Type;

export const TwoFactorPagePropsSchema = Schema.Struct({
  ...VerifyEmailPropsSchema.fields,
  signInHref: Schema.optional(Schema.String),
  messages: Schema.optional(TwoFactorMessages),
  oauthQuery: Schema.optional(
    Schema.Redacted(Schema.String, { disallowJsonEncode: true }),
  ),
}).annotate({ identifier: "TwoFactorPageProps" });
export type TwoFactorPageProps = typeof TwoFactorPagePropsSchema.Type;

export const TwoFactorMode = Schema.Literals([
  "totp",
  "email",
  "backup",
]).annotate({ identifier: "TwoFactorMode" });
export const TwoFactorFields = Schema.Struct({
  code: Schema.String,
  trustDevice: Schema.Boolean,
}).annotate({ identifier: "TwoFactorFields" });
export const TwoFactorSecrets = Schema.Redacted(TwoFactorFields, {
  disallowJsonEncode: true,
});
export const TwoFactorIssue = Schema.Literals([
  "invalid",
  "badCode",
  "send",
  "verify",
  "rateLimited",
  "unavailable",
  "network",
]).annotate({ identifier: "TwoFactorIssue" });

export const TwoFactorVerificationResult = Schema.Union([
  Schema.Struct({
    url: Schema.String.check(
      Schema.isPattern(
        /^(?:https?:\/\/[^/?#\s\\]+(?:[/?#][^\s\\]*)?|\/(?!\/)[^\s\\]*)$/i,
      ),
    ),
  }),
  SignInResponse,
]).annotate({ identifier: "TwoFactorVerificationResult" });
