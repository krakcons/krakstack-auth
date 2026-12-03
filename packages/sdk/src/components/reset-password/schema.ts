import { Schema } from "effect";
import { EmailAddress } from "../../schema.js";

const message = Schema.optionalKey(Schema.String);
const messages = Schema.Struct({
  requestTitle: message,
  requestDescription: message,
  confirmationTitle: message,
  confirmationDescription: message,
  resetTitle: message,
  resetDescription: message,
  email: message,
  password: message,
  request: message,
  reset: message,
  sending: message,
  resend: message,
  countdown: message,
  invalidEmail: message,
  invalidPassword: message,
  requestFailed: message,
  resetFailed: message,
  rateLimited: message,
  unavailable: message,
  network: message,
  changed: message,
  back: message,
}).annotate({ identifier: "PasswordResetMessages" });
export type PasswordResetMessages = Required<typeof messages.Type>;

const classes = Schema.Struct({
  root: message,
  title: message,
  form: message,
  hint: message,
  address: message,
  action: message,
  spinner: message,
  error: message,
}).annotate({ identifier: "PasswordResetClasses" });

const commonFields = {
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.Literals(["en", "fr"])),
  messages: Schema.optional(messages),
  classes: Schema.optional(classes),
};

export const ResetPasswordPropsSchema = Schema.Struct({
  ...commonFields,
  defaultRedirectTo: Schema.optional(Schema.String),
}).annotate({ identifier: "ResetPasswordProps" });
export type ResetPasswordProps = typeof ResetPasswordPropsSchema.Type;

const Confirmation = Schema.Struct({
  email: EmailAddress,
  resetSentAt: Schema.Int.check(Schema.isGreaterThan(0)),
}).annotate({ identifier: "PasswordResetPageConfirmation" });

export const PasswordResetPropsSchema = Schema.Struct({
  ...commonFields,
  initialEmail: Schema.optional(Schema.String),
  confirmation: Schema.optional(Confirmation),
  signInHref: Schema.optional(Schema.String),
  token: Schema.optional(Schema.Redacted(Schema.String, { disallowJsonEncode: true })),
  redirectTo: Schema.String,
}).annotate({ identifier: "PasswordResetPageProps" });

export type PasswordResetPageProps = typeof PasswordResetPropsSchema.Type;

export const PasswordResetInputs = Schema.Struct({
  email: Schema.String,
  password: Schema.String,
}).annotate({ identifier: "PasswordResetInputs" });

export const NewPassword = Schema.String.check(Schema.isMinLength(8)).annotate({
  identifier: "ResetNewPassword",
});

export const PasswordResetFailure = Schema.Literals([
  "network",
  "rateLimited",
  "unavailable",
]).annotate({ identifier: "PasswordResetFailure" });

export const PasswordResetModel = Schema.Struct({
  step: Schema.Literals(["request", "confirmation", "reset", "complete"]),
  pending: Schema.Boolean,
  email: Schema.String,
  sentAt: Schema.optional(Schema.Finite),
  resendSeconds: Schema.Int,
  issue: Schema.optional(
    Schema.Union([
      PasswordResetFailure,
      Schema.Literals(["invalidEmail", "invalidPassword", "requestFailed", "resetFailed"]),
    ]),
  ),
}).annotate({ identifier: "PasswordResetModel" });
