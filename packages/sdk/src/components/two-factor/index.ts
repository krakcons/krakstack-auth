import { Effect, Redacted, Schema } from "effect";
import { HttpClientError, HttpClientResponse } from "effect/http";
import { Command, Component, UiSchema } from "effect/ui";
import {
  AuthBadRequest,
  AuthInternalServerError,
  AuthTooManyRequests,
} from "../../auth/schema.js";
import { authHttpClient } from "../auth-client-api.js";
import { VerificationCode } from "../auth-code-input/schema.js";
import {
  TwoFactorFields,
  TwoFactorIssue,
  TwoFactorMode,
  TwoFactorPagePropsSchema,
  TwoFactorSecrets,
  TwoFactorVerificationResult,
  type TwoFactorMessages,
  type TwoFactorPageProps,
} from "./schema.js";

const defaultMessages = {
  en: {
    title: "Two-factor verification",
    totp: "Enter the code from your authenticator app to continue.",
    email: "Enter the verification code sent to your email to continue.",
    backup: "Enter one of your backup codes to continue.",
    totpCode: "Authentication code",
    emailCode: "Email verification code",
    backupCode: "Backup code",
    trust: "Trust this device for 30 days",
    submit: "Submit",
    invalid: "Enter a valid code.",
    badCode: "The code is invalid or has expired.",
    send: "Could not send an email verification code.",
    verify: "Could not verify the code.",
    sent: "A verification code was sent to your email.",
    rateLimited: "Too many attempts. Please wait a moment before trying again.",
    unavailable:
      "The authentication service is temporarily unavailable. Please try again.",
    network:
      "We couldn't reach the server. Check your connection and try again.",
    useTotp: "Use authenticator code",
    useBackup: "Use a backup code",
    sendEmail: "Send email code",
  },
  fr: {
    title: "Vérification à deux facteurs",
    totp: "Saisissez le code de votre application d’authentification pour continuer.",
    email:
      "Saisissez le code de vérification envoyé à votre courriel pour continuer.",
    backup: "Saisissez l’un de vos codes de secours pour continuer.",
    totpCode: "Code d’authentification",
    emailCode: "Code de vérification par courriel",
    backupCode: "Code de secours",
    trust: "Faire confiance à cet appareil pendant 30 jours",
    submit: "Soumettre",
    invalid: "Saisissez un code valide.",
    badCode: "Le code est invalide ou a expiré.",
    send: "Impossible d’envoyer un code de vérification par courriel.",
    verify: "Impossible de vérifier le code.",
    sent: "Un code de vérification a été envoyé à votre courriel.",
    rateLimited:
      "Trop de tentatives. Veuillez patienter un moment avant de réessayer.",
    unavailable:
      "Le service d’authentification est temporairement indisponible. Veuillez réessayer.",
    network:
      "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    useTotp: "Utiliser le code d’authentification",
    useBackup: "Utiliser un code de secours",
    sendEmail: "Envoyer un code par courriel",
  },
} satisfies Record<"en" | "fr", TwoFactorMessages>;

export const resolveTwoFactorLocale = (locale?: string) =>
  locale?.toLowerCase().split("-")[0] === "fr" ? "fr" : "en";

export const resolveTwoFactorMessages = (
  props: TwoFactorPageProps,
  fallbackLocale?: string,
) =>
  props.messages ??
  defaultMessages[resolveTwoFactorLocale(props.locale ?? fallbackLocale)];

type Mode = typeof TwoFactorMode.Type;
export const twoFactorCodeLabel = (mode: Mode, copy: TwoFactorMessages) =>
  mode === "backup"
    ? copy.backupCode
    : mode === "email"
      ? copy.emailCode
      : copy.totpCode;

export const twoFactorRequest = (
  baseUrl: string | undefined,
  locale: () => "en" | "fr",
  mode: Mode,
  payload: typeof TwoFactorFields.Type & { oauth_query?: string },
) =>
  Effect.gen(function* () {
    const { auth } = yield* authHttpClient(baseUrl, locale);
    const request = { payload, responseMode: "response-only" } as const;
    const response = yield* mode === "backup"
      ? auth.twoFactorVerifyBackupCode(request)
      : mode === "email"
        ? auth.twoFactorVerifyOtp(request)
        : auth.twoFactorVerifyTotp(request);
    // OAuth continuation can return a redirect instead of the usual session payload.
    const ok = yield* HttpClientResponse.filterStatusOk(response);
    return yield* HttpClientResponse.schemaBodyJson(
      TwoFactorVerificationResult,
    )(ok);
  });

const sendTwoFactorEmail = (
  baseUrl: string | undefined,
  locale: () => "en" | "fr",
) =>
  authHttpClient(baseUrl, locale).pipe(
    Effect.flatMap((client) => client.auth.twoFactorSendOtp({ payload: {} })),
  );

const Model = Schema.Struct({
  mode: TwoFactorMode,
  pending: Schema.Boolean,
  emailSent: Schema.Boolean,
  trustDevice: Schema.Boolean,
  issue: Schema.optional(TwoFactorIssue),
}).annotate({ identifier: "TwoFactorPageModel" });
export const TwoFactorMessage = UiSchema.TaggedEnum({
  ModeChanged: { mode: TwoFactorMode },
  TrustChanged: { checked: Schema.Boolean },
  SendEmail: { locale: TwoFactorPagePropsSchema.fields.locale },
  Submitted: {
    fields: TwoFactorSecrets,
    locale: TwoFactorPagePropsSchema.fields.locale,
  },
  EmailSent: {
    success: Schema.Boolean,
    issue: Schema.optional(TwoFactorIssue),
  },
  Verified: {
    success: Schema.Boolean,
    issue: Schema.optional(TwoFactorIssue),
    redirectTo: Schema.optional(Schema.String),
  },
}).annotate({ identifier: "TwoFactorPageMessage" });
export const TwoFactorEvent = UiSchema.TaggedEnum({
  Authenticated: {
    redirectTo: Schema.String,
    fromResponse: Schema.optional(Schema.Literal(true)),
  },
}).annotate({ identifier: "TwoFactorPageEvent" });

type RequestError = Effect.Error<
  ReturnType<typeof sendTwoFactorEmail | typeof twoFactorRequest>
>;
const requestIssue = (error: RequestError, action: "send" | "verify") => {
  if (error instanceof AuthBadRequest)
    return action === "verify" ? "badCode" : "send";
  if (error instanceof AuthTooManyRequests) return "rateLimited";
  if (error instanceof AuthInternalServerError) return "unavailable";
  if (HttpClientError.isHttpClientError(error)) {
    if (error.reason._tag === "TransportError") return "network";
    if (error.reason._tag === "StatusCodeError") {
      const { status } = error.reason.response;
      if (status === 429) return "rateLimited";
      if (action === "verify" && status === 400) return "badCode";
      if (action === "verify" && status >= 400 && status < 500) return "verify";
    }
    return "unavailable";
  }
  return action;
};

export class RunTwoFactor extends Command.Service<RunTwoFactor>()(
  "auth/RunTwoFactor",
  {
    args: {
      ...TwoFactorPagePropsSchema.fields,
      mode: TwoFactorMode,
      fields: Schema.optional(TwoFactorSecrets),
    },
    success: TwoFactorMessage,
  },
) {
  static layer = (
    refreshSession?: (baseUrl: string | undefined) => Effect.Effect<boolean>,
  ) =>
    RunTwoFactor.toLayer(({ baseUrl, locale, fields, mode, oauthQuery }) => {
      const language = () => locale ?? "en";
      if (!fields)
        return sendTwoFactorEmail(baseUrl, language).pipe(
          Effect.match({
            onFailure: (error) =>
              TwoFactorMessage.EmailSent({
                success: false,
                issue: requestIssue(error, "send"),
              }),
            onSuccess: () => TwoFactorMessage.EmailSent({ success: true }),
          }),
        );
      const input = Redacted.value(fields);
      const payload = oauthQuery
        ? { ...input, oauth_query: Redacted.value(oauthQuery) }
        : input;
      return twoFactorRequest(baseUrl, language, mode, payload).pipe(
        Effect.matchEffect({
          onFailure: (error) =>
            Effect.succeed(
              TwoFactorMessage.Verified({
                success: false,
                issue: requestIssue(error, "verify"),
              }),
            ),
          onSuccess: (result) => {
            const redirectTo = "url" in result ? result.url : undefined;
            return (refreshSession?.(baseUrl) ?? Effect.succeed(true)).pipe(
              Effect.map((success) =>
                TwoFactorMessage.Verified({ success, redirectTo }),
              ),
            );
          },
        }),
      );
    });
  static live = RunTwoFactor.layer();
}

export const twoFactorOptions = {
  name: "TwoFactor",
  props: TwoFactorPagePropsSchema,
  model: Model,
  message: TwoFactorMessage,
  events: TwoFactorEvent,
  restore: false,
} as const;
type M = typeof Model.Type;
type Msg = typeof TwoFactorMessage.Type;
type E = typeof TwoFactorEvent.Type;
const update: (
  context: Component.Update<M, Msg, E, TwoFactorPageProps>,
  message: Msg,
) => M | Component.Step<M, Msg, E, RunTwoFactor> = Component.define(
  twoFactorOptions,
).update({
  ModeChanged: ($, { mode }) =>
    $.model.pending ? $.model : $.evolve({ mode, issue: undefined }),
  TrustChanged: ($, { checked }) => $.evolve({ trustDevice: checked }),
  SendEmail: ($, { locale }) =>
    $.model.pending
      ? $.model
      : $.evolve({ pending: true, issue: undefined }).run(
          RunTwoFactor.make({
            ...$.props,
            mode: "email",
            locale: locale ?? $.props.locale,
          }),
        ),
  Submitted: ($, { fields, locale }) => {
    if ($.model.pending) return $.model;
    const input = Redacted.value(fields);
    const code = input.code.trim();
    if (
      !Schema.is(
        $.model.mode === "backup" ? Schema.NonEmptyString : VerificationCode,
      )(code)
    )
      return $.evolve({ issue: "invalid" });
    return $.evolve({ pending: true, issue: undefined }).run(
      RunTwoFactor.make({
        ...$.props,
        mode: $.model.mode,
        locale: locale ?? $.props.locale,
        fields: Redacted.make({ ...input, code }),
      }),
    );
  },
  EmailSent: ($, { success, issue }) =>
    !$.model.pending
      ? $.model
      : success
        ? $.evolve({ mode: "email", pending: false, emailSent: true })
        : $.evolve({ pending: false, issue: issue ?? "send" }),
  Verified: ($, { success, redirectTo, issue }) =>
    !$.model.pending
      ? $.model
      : success
        ? $.evolve({ pending: false }).emit(
            TwoFactorEvent.Authenticated({
              redirectTo: redirectTo ?? $.props.defaultRedirectTo ?? "/",
              fromResponse: redirectTo === undefined ? undefined : true,
            }),
          )
        : $.evolve({ pending: false, issue: issue ?? "verify" }),
});
export const twoFactorBehaviours = {
  init: (): M => ({
    mode: "totp",
    pending: false,
    emailSent: false,
    trustDevice: true,
  }),
  update,
};
