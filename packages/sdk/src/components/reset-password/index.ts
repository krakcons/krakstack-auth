import { Clock, Effect, Redacted, Schema, Stream } from "effect";
import { HttpClientError } from "effect/http";
import { Command, Component, Subscription, UiSchema } from "effect/ui";
import { AuthInternalServerError, AuthTooManyRequests } from "../../auth/schema.js";
import { EmailAddress } from "../../schema.js";
import {
  passwordResetResendSeconds,
  requestPasswordResetEmail,
  resetPasswordAndSignOut,
} from "../password-reset.js";
import {
  NewPassword,
  PasswordResetFailure,
  PasswordResetInputs,
  PasswordResetModel,
  PasswordResetPropsSchema,
  type PasswordResetMessages,
  type PasswordResetPageProps,
} from "./schema.js";

const defaultMessages = {
  en: {
    requestTitle: "Reset password",
    requestDescription: "Enter your email and we will send a reset link if an account exists.",
    confirmationTitle: "Check your email",
    confirmationDescription: "If an account exists for {email}, we’ve sent a password-reset link.",
    resetTitle: "Choose a new password",
    resetDescription: "Enter a new password for your account.",
    email: "Email",
    password: "New password",
    request: "Send reset link",
    reset: "Submit",
    sending: "Sending reset email…",
    resend: "Resend email",
    countdown: "Resend in {seconds}s",
    invalidEmail: "Enter a valid email address.",
    invalidPassword: "Enter at least eight characters.",
    requestFailed: "Unable to send password reset email.",
    resetFailed: "Unable to reset password.",
    network: "We couldn't reach the server. Check your connection and try again.",
    rateLimited: "Too many attempts. Please wait a moment before trying again.",
    unavailable: "The authentication service is temporarily unavailable. Please try again.",
    changed: "Your password has been reset. Sign in with your new password.",
    back: "Back to sign in",
  },
  fr: {
    requestTitle: "Réinitialiser le mot de passe",
    requestDescription:
      "Saisissez votre courriel et nous enverrons un lien de réinitialisation si un compte existe.",
    confirmationTitle: "Consultez votre courriel",
    confirmationDescription:
      "Si un compte existe pour {email}, nous avons envoyé un lien de réinitialisation.",
    resetTitle: "Choisir un nouveau mot de passe",
    resetDescription: "Saisissez un nouveau mot de passe pour votre compte.",
    email: "Courriel",
    password: "Nouveau mot de passe",
    request: "Envoyer le lien",
    reset: "Soumettre",
    sending: "Envoi du courriel de réinitialisation…",
    resend: "Renvoyer le courriel",
    countdown: "Renvoyer dans {seconds} s",
    invalidEmail: "Saisissez une adresse courriel valide.",
    invalidPassword: "Saisissez au moins huit caractères.",
    requestFailed: "Impossible d'envoyer le courriel de réinitialisation.",
    resetFailed: "Impossible de réinitialiser le mot de passe.",
    network: "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    rateLimited: "Trop de tentatives. Veuillez patienter un moment avant de réessayer.",
    unavailable:
      "Le service d’authentification est temporairement indisponible. Veuillez réessayer.",
    changed:
      "Votre mot de passe a été réinitialisé. Connectez-vous avec votre nouveau mot de passe.",
    back: "Retour à la connexion",
  },
} satisfies Record<"en" | "fr", PasswordResetMessages>;

export const resolvePasswordResetLocale = (locale?: string) =>
  locale?.trim().toLowerCase().split("-")[0] === "fr" ? "fr" : "en";

const Inputs = Schema.Redacted(PasswordResetInputs, {
  disallowJsonEncode: true,
});
const Callback = Schema.optional(Schema.Redacted(Schema.String, { disallowJsonEncode: true }));
export const PasswordResetPageMessage = UiSchema.TaggedEnum({
  Submitted: {
    fields: Inputs,
    locale: PasswordResetPropsSchema.fields.locale,
    callback: Callback,
  },
  Completed: {
    reset: Schema.Boolean,
    success: Schema.Boolean,
    sentAt: Schema.optional(Schema.Finite),
    issue: Schema.optional(PasswordResetFailure),
  },
  Ticked: { now: Schema.Finite },
}).annotate({ identifier: "PasswordResetPageMessage" });
const Event = UiSchema.TaggedEnum({
  PasswordChanged: {},
}).annotate({ identifier: "PasswordResetPageEvent" });
export type PasswordResetEvent = typeof Event.Type;

export class RunPasswordReset extends Command.Service<RunPasswordReset>()("auth/RunPasswordReset", {
  args: {
    baseUrl: PasswordResetPropsSchema.fields.baseUrl,
    locale: PasswordResetPropsSchema.fields.locale,
    token: PasswordResetPropsSchema.fields.token,
    initialEmail: PasswordResetPropsSchema.fields.initialEmail,
    signInHref: PasswordResetPropsSchema.fields.signInHref,
    redirectTo: PasswordResetPropsSchema.fields.redirectTo,
    callback: Callback,
    fields: Inputs,
  },
  success: PasswordResetPageMessage,
}) {
  static live = RunPasswordReset.toLayer(
    ({ token, fields, locale, baseUrl, redirectTo, callback }) => {
      const { email, password } = Redacted.value(fields);
      const language = () => locale ?? "en";
      const request = token
        ? resetPasswordAndSignOut({
            baseUrl,
            locale: language,
            newPassword: password,
            token: Redacted.value(token),
          }).pipe(Effect.asVoid)
        : requestPasswordResetEmail({
            baseUrl,
            locale: language,
            email: email.trim(),
            redirectTo: callback ? Redacted.value(callback) : redirectTo,
          }).pipe(Effect.asVoid);
      return request.pipe(
        Effect.flatMap(() =>
          token
            ? Effect.succeed(PasswordResetPageMessage.Completed({ reset: true, success: true }))
            : Clock.currentTimeMillis.pipe(
                Effect.map((sentAt) =>
                  PasswordResetPageMessage.Completed({ reset: false, success: true, sentAt }),
                ),
              ),
        ),
        Effect.catch((error) =>
          Effect.succeed(
            PasswordResetPageMessage.Completed({
              reset: Boolean(token),
              success: false,
              issue:
                error instanceof AuthTooManyRequests
                  ? "rateLimited"
                  : error instanceof AuthInternalServerError
                    ? "unavailable"
                    : HttpClientError.isHttpClientError(error)
                      ? error.reason._tag === "TransportError"
                        ? "network"
                        : error.reason._tag === "StatusCodeError" &&
                            error.reason.response.status === 429
                          ? "rateLimited"
                          : "unavailable"
                      : undefined,
            }),
          ),
        ),
      );
    },
  );
}

export const passwordResetOptions = {
  name: "ResetPassword",
  props: PasswordResetPropsSchema,
  model: PasswordResetModel,
  message: PasswordResetPageMessage,
  events: Event,
  restore: false,
} as const;

type M = typeof PasswordResetModel.Type;
type Msg = typeof PasswordResetPageMessage.Type;
const update: (
  context: Component.Update<M, Msg, PasswordResetEvent, PasswordResetPageProps>,
  message: Msg,
) => M | Component.Step<M, Msg, PasswordResetEvent, RunPasswordReset> = Component.define(
  passwordResetOptions,
).update({
  Submitted: ($, { fields, locale, callback }) => {
    const { step, pending, resendSeconds } = $.model;
    if (pending || step === "complete" || (step === "confirmation" && resendSeconds > 0))
      return $.model;
    const reset = step === "reset";
    const input = Redacted.value(fields);
    const email = step === "confirmation" ? $.model.email : input.email.trim();
    if (reset && !Schema.is(NewPassword)(input.password))
      return $.evolve({ issue: "invalidPassword" });
    if (!reset && !Schema.is(EmailAddress)(email)) return $.evolve({ issue: "invalidEmail" });
    return $.evolve({
      email: reset ? "" : email,
      pending: true,
      issue: undefined,
    }).run(
      RunPasswordReset.make({
        ...$.props,
        fields: Redacted.make({
          email: reset ? "" : email,
          password: reset ? input.password : "",
        }),
        locale: locale ?? $.props.locale,
        callback,
      }),
    );
  },
  Completed: ($, { reset, success, sentAt, issue }) => {
    if (!$.model.pending || reset !== ($.model.step === "reset")) return $.model;
    if (!success)
      return $.evolve({
        pending: false,
        issue: issue ?? (reset ? "resetFailed" : "requestFailed"),
      });
    if (reset) return $.evolve({ step: "complete", pending: false }).emit(Event.PasswordChanged());
    // Older command layers complete without a timestamp.
    const when = sentAt ?? Date.now();
    return $.evolve({
      step: "confirmation",
      pending: false,
      sentAt: when,
      resendSeconds: passwordResetResendSeconds(when, when),
    });
  },
  Ticked: ($, { now }) => {
    const resendSeconds = passwordResetResendSeconds($.model.sentAt ?? null, now);
    return resendSeconds === $.model.resendSeconds ? $.model : $.evolve({ resendSeconds });
  },
});

const tick = Subscription.make(
  "auth/PasswordResetResendClock",
  Stream.fromEffectRepeat(
    Effect.sleep("1 second").pipe(
      Effect.andThen(Clock.currentTimeMillis),
      Effect.map((now) => PasswordResetPageMessage.Ticked({ now })),
    ),
  ),
);

export const passwordResetBehaviours = {
  init: ({ props }: { props: PasswordResetPageProps }): M => {
    const now = Date.now();
    const confirmation =
      !props.token && props.confirmation && props.confirmation.resetSentAt <= now
        ? props.confirmation
        : undefined;
    const sentAt = confirmation?.resetSentAt;
    return {
      step: props.token ? "reset" : confirmation ? "confirmation" : "request",
      pending: false,
      email: confirmation?.email ?? "",
      sentAt,
      resendSeconds: passwordResetResendSeconds(sentAt ?? null, now),
    };
  },
  update,
  subscriptions: ({ model }: { model: M }) => [model.resendSeconds > 0 && tick],
};

export const passwordResetSubmission = (
  fields: Partial<typeof PasswordResetInputs.Type>,
  locale: "en" | "fr",
  callback?: string,
) =>
  PasswordResetPageMessage.Submitted({
    fields: Redacted.make({
      email: fields.email ?? "",
      password: fields.password ?? "",
    }),
    locale,
    callback: callback ? Redacted.make(callback) : undefined,
  });

export const getPasswordResetForm = (
  model: M,
  props: PasswordResetPageProps,
  locale: "en" | "fr",
) => {
  const copy = { ...defaultMessages[locale], ...props.messages };
  const { step, issue, pending, resendSeconds } = model;
  const confirmation = step === "confirmation";
  const reset = step === "reset" || step === "complete";
  const invalidEmail = issue === "invalidEmail";
  const invalidPassword = issue === "invalidPassword";
  const [before, after] = copy.confirmationDescription.split("{email}", 2);
  return {
    title: reset ? copy.resetTitle : confirmation ? copy.confirmationTitle : copy.requestTitle,
    description: reset ? copy.resetDescription : confirmation ? before : copy.requestDescription,
    emailDescription:
      confirmation && after !== undefined ? { email: model.email, after } : undefined,
    email: copy.email,
    password: copy.password,
    button: reset
      ? copy.reset
      : !confirmation
        ? copy.request
        : resendSeconds > 0
          ? copy.countdown.replace("{seconds}", String(resendSeconds))
          : copy.resend,
    disabled: pending || (confirmation && resendSeconds > 0),
    status: step === "complete" ? copy.changed : pending && !reset ? copy.sending : undefined,
    emailError: invalidEmail ? copy.invalidEmail : undefined,
    passwordError: invalidPassword ? copy.invalidPassword : undefined,
    error: issue && !invalidEmail && !invalidPassword ? copy[issue] : undefined,
    back: copy.back,
  };
};
