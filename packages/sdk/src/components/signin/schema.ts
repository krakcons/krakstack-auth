import { Schema } from "effect";
import { VerifyEmailPropsSchema } from "../verify-email/schema.js";
import { ExtraProjectAuthOptions } from "../../extra/schema.js";

export const SigninStep = Schema.Literals([
  "email",
  "methods",
  "password",
  "code",
]).annotate({ identifier: "SigninStep" });

export const SigninPagePropsSchema = Schema.Struct({
  ...VerifyEmailPropsSchema.fields,
  projectId: Schema.optional(Schema.String),
  clientId: Schema.optional(Schema.String),
  organizationSlug: Schema.optional(Schema.String),
  initialEmail: Schema.optional(Schema.String),
  initialMethod: Schema.optional(Schema.Literals(["password", "emailOtp"])),
  methods: Schema.optional(ExtraProjectAuthOptions),
  lastUsed: Schema.optional(Schema.String),
  ssoLabel: Schema.optional(Schema.String),
  socialCallbackURL: Schema.optional(Schema.String),
  search: Schema.optional(Schema.String),
  errorCallbackURL: Schema.optional(Schema.String),
  oauthQuery: Schema.optional(
    Schema.Redacted(Schema.String, { disallowJsonEncode: true }),
  ),
  sso: Schema.optional(Schema.Boolean),
}).annotate({ identifier: "SigninPageProps" });
export type SigninPageProps = typeof SigninPagePropsSchema.Type;

export const SigninIntent = Schema.Literals([
  "continue",
  "choosePassword",
  "password",
  "sendCode",
  "resendCode",
  "verifyCode",
  "resetPassword",
  "google",
  "sso",
]).annotate({ identifier: "SigninIntent" });
export const SigninFields = Schema.Struct({
  email: Schema.String,
  password: Schema.String,
  otp: Schema.String,
}).annotate({ identifier: "SigninFields" });
