import { Effect, Redacted, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { HttpClientError } from "effect/http";
import {
  AuthBadRequest,
  AuthInternalServerError,
  AuthTooManyRequests,
} from "../../auth/schema.js";
import { authHttpClient } from "../auth-client-api.js";
import {
  VerificationAction,
  VerificationEmail,
  VerificationFields,
  VerifyEmailPropsSchema,
} from "./schema.js";
import { VerificationCode } from "../auth-code-input/schema.js";

export const verifyEmailMessages = {
  en: {
    title: "Verify your email",
    description: "Enter the one-time code sent to your email address.",
    email: "Email",
    code: "Verification code",
    submit: "Submit",
    resend: "Resend code",
    resent: "A new verification code has been sent.",
    invalidEmail: "Enter a valid email address.",
    invalidCode: "Enter a valid verification code.",
    failed: "Unable to verify email.",
    badCode: "The code is invalid or has expired.",
    rateLimited: "Too many attempts. Please wait a moment before trying again.",
    unavailable:
      "The authentication service is temporarily unavailable. Please try again.",
    network:
      "We couldn't reach the server. Check your connection and try again.",
    resendFailed: "Unable to send verification code.",
    back: "Back to sign in",
  },
  fr: {
    title: "Vérifier votre courriel",
    description:
      "Saisissez le code à usage unique envoyé à votre adresse courriel.",
    email: "Courriel",
    code: "Code de vérification",
    submit: "Soumettre",
    resend: "Renvoyer le code",
    resent: "Un nouveau code de vérification a été envoyé.",
    invalidEmail: "Saisissez une adresse courriel valide.",
    invalidCode: "Saisissez un code de vérification valide.",
    failed: "Impossible de vérifier le courriel.",
    badCode: "Le code est invalide ou a expiré.",
    rateLimited:
      "Trop de tentatives. Veuillez patienter un moment avant de réessayer.",
    unavailable:
      "Le service d’authentification est temporairement indisponible. Veuillez réessayer.",
    network:
      "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    resendFailed: "Impossible d’envoyer le code de vérification.",
    back: "Retour à la connexion",
  },
};

type Fields = typeof VerificationFields.Type;
type Action = typeof VerificationAction.Type;
const verifyEmailInput = Schema.Struct({
  ...VerifyEmailPropsSchema.fields,
  initialEmail: Schema.optional(Schema.String),
  signInHref: Schema.optional(Schema.String),
}).annotate({ identifier: "VerifyEmailHtmlProps" });

export const emailVerificationRequest = (
  baseUrl: string | undefined,
  locale: (() => "en" | "fr") | undefined,
  action: Action,
  fields: Fields,
) =>
  authHttpClient(baseUrl, locale).pipe(
    Effect.flatMap((client) =>
      action === "resend"
        ? client.auth
            .sendVerificationOtp({
              payload: {
                email: fields.email.trim(),
                type: "email-verification",
              },
            })
            .pipe(Effect.asVoid)
        : client.auth
            .verifyEmailOtp({
              payload: { email: fields.email.trim(), otp: fields.otp.trim() },
            })
            .pipe(Effect.asVoid),
    ),
  );

export const verificationIssue = (action: Action, fields: Fields) => {
  if (!Schema.is(VerificationEmail)(fields.email.trim())) return "invalidEmail";
  if (action === "verify" && !Schema.is(VerificationCode)(fields.otp.trim()))
    return "invalidCode";
  return undefined;
};

const SecretFields = Schema.Redacted(VerificationFields, {
  disallowJsonEncode: true,
});
const Issue = Schema.Literals([
  "invalidEmail",
  "invalidCode",
  "failed",
  "resendFailed",
  "badCode",
  "rateLimited",
  "unavailable",
  "network",
]);
const Model = Schema.Struct({
  pending: Schema.Boolean,
  resent: Schema.Boolean,
  issue: Schema.optional(Issue),
}).annotate({ identifier: "VerifyEmailModel" });

export const VerifyEmailMessage = UiSchema.TaggedEnum({
  Submitted: {
    action: VerificationAction,
    fields: SecretFields,
    locale: VerifyEmailPropsSchema.fields.locale,
  },
  Completed: {
    action: VerificationAction,
    success: Schema.Boolean,
    issue: Schema.optional(Issue),
  },
}).annotate({ identifier: "VerifyEmailMessage" });

const Events = UiSchema.TaggedEnum({ Verified: {} }).annotate({
  identifier: "VerifyEmailEvent",
});
type Props = typeof verifyEmailInput.Type;

export class RunEmailVerification extends Command.Service<RunEmailVerification>()(
  "auth/RunEmailVerification",
  {
    args: {
      action: VerificationAction,
      fields: SecretFields,
      baseUrl: VerifyEmailPropsSchema.fields.baseUrl,
      locale: VerifyEmailPropsSchema.fields.locale,
    },
    success: VerifyEmailMessage,
  },
) {
  static live = RunEmailVerification.toLayer(
    ({ action, fields, baseUrl, locale }) =>
      emailVerificationRequest(
        baseUrl,
        () => locale ?? "en",
        action,
        Redacted.value(fields),
      ).pipe(
        Effect.match({
          onFailure: (error) => {
            const issue =
              error instanceof AuthTooManyRequests
                ? "rateLimited"
                : error instanceof AuthBadRequest && action === "verify"
                  ? "badCode"
                  : error instanceof AuthInternalServerError
                    ? "unavailable"
                    : HttpClientError.isHttpClientError(error)
                      ? error.reason._tag === "TransportError"
                        ? "network"
                        : error.reason._tag === "StatusCodeError" &&
                            error.reason.response.status === 429
                          ? "rateLimited"
                          : "unavailable"
                      : undefined;
            return VerifyEmailMessage.Completed({
              action,
              success: false,
              issue,
            });
          },
          onSuccess: () =>
            VerifyEmailMessage.Completed({ action, success: true }),
        }),
      ),
  );
}

export const verifyEmailOptions = {
  name: "VerifyEmail",
  props: verifyEmailInput,
  model: Model,
  message: VerifyEmailMessage,
  events: Events,
  restore: false,
} as const;

type State = typeof Model.Type;
type Message = typeof VerifyEmailMessage.Type;
type Event = typeof Events.Type;
const update: (
  context: Component.Update<State, Message, Event, Props>,
  message: Message,
) => State | Component.Step<State, Message, Event, RunEmailVerification> =
  Component.define(verifyEmailOptions).update({
    Submitted: ($, { action, fields, locale }) => {
      if ($.model.pending) return $.model;
      const issue = verificationIssue(action, Redacted.value(fields));
      if (issue) return $.evolve({ issue });
      return $.evolve({ pending: true, issue: undefined }).run(
        RunEmailVerification.make({
          action,
          fields,
          baseUrl: $.props.baseUrl,
          locale: locale ?? $.props.locale,
        }),
      );
    },
    Completed: ($, { action, success, issue }) => {
      if (!$.model.pending) return $.model;
      if (!success)
        return $.evolve({
          pending: false,
          issue: issue ?? (action === "resend" ? "resendFailed" : "failed"),
        });
      if (action === "resend")
        return $.evolve({ pending: false, resent: true });
      return $.evolve({ pending: false }).emit(Events.Verified());
    },
  });

export const verifyEmailBehaviours = {
  init: (): State => ({ pending: false, resent: false }),
  update,
};
