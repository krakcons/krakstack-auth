import { Clock, Effect, Redacted, Schema, Stream } from "effect";
import {
  Command,
  Component,
  Query,
  Subscription,
  UiSchema,
  View,
} from "effect/ui";
import { HttpClientError } from "effect/http";
import {
  AuthBadRequest,
  AuthInternalServerError,
  AuthTooManyRequests,
  AuthUnauthorized,
} from "../../auth/schema.js";
import { ExtraProjectAuthOptions } from "../../extra/schema.js";
import { EmailAddress } from "../../schema.js";
import { authHttpClient } from "../auth-client-api.js";
import { VerificationCode } from "../auth-code-input/schema.js";
import { SignOut } from "../auth-provider/index.js";
import { getLastUsedLoginMethod } from "../login-hint.js";
import {
  EMAIL_OTP_RESEND_COOLDOWN_SECONDS,
  emailOtpResendSeconds,
  shouldSendEmailOtp,
} from "../email-otp-state.js";
import {
  passwordResetCallbackUrl,
  passwordResetConfirmationSearch,
} from "../password-reset.js";
import {
  SigninFields,
  SigninIntent,
  SigninPagePropsSchema,
  SigninStep,
  type SigninPageProps,
} from "./schema.js";
import { defaultMessages } from "./messages.js";

export const SwitchAccountMessage = UiSchema.TaggedEnum({
  Requested: {},
  SignedOut: {},
  Failed: {},
}).annotate({ identifier: "SigninSwitchAccountMessage" });
const SwitchAccountEvent = UiSchema.TaggedEnum({ SignedOut: {} }).annotate({
  identifier: "SigninSwitchAccountEvent",
});
const SwitchAccountStatus = Schema.Literals([
  "idle",
  "pending",
  "failed",
]).annotate({
  identifier: "SigninSwitchAccountStatus",
});
export const switchAccountOptions = {
  name: "SigninSwitchAccount",
  props: Schema.Struct({
    baseUrl: SigninPagePropsSchema.fields.baseUrl,
    locale: SigninPagePropsSchema.fields.locale,
    email: Schema.optional(Schema.String),
    continueHref: Schema.optional(Schema.String),
  }).annotate({
    identifier: "SigninSwitchAccountProps",
  }),
  model: SwitchAccountStatus,
  message: SwitchAccountMessage,
  events: SwitchAccountEvent,
  restore: false,
} as const;
type SwitchStatus = typeof SwitchAccountStatus.Type;
type SwitchMessage = typeof SwitchAccountMessage.Type;
type SwitchEvent = typeof SwitchAccountEvent.Type;
type SwitchProps = typeof switchAccountOptions.props.Type;
const updateSwitchAccount: (
  $: Component.Update<SwitchStatus, SwitchMessage, SwitchEvent, SwitchProps>,
  message: SwitchMessage,
) =>
  | SwitchStatus
  | Component.Step<SwitchStatus, SwitchMessage, SwitchEvent, SignOut> =
  Component.define(switchAccountOptions).update({
    Requested: ($) =>
      $.model === "pending"
        ? $.model
        : $.set("pending").run(
            SignOut.make({ baseUrl: $.props.baseUrl }).pipe(
              Command.match({
                onSuccess: () => SwitchAccountMessage.SignedOut(),
                onFailure: () => SwitchAccountMessage.Failed(),
              }),
            ),
          ),
    SignedOut: ($) => $.emit(SwitchAccountEvent.SignedOut()),
    Failed: ($) => $.set("failed"),
  });
export const switchAccountBehaviours = {
  init: (): SwitchStatus => "idle",
  update: updateSwitchAccount,
};
export const SwitchAccountModel = Component.define(switchAccountOptions)
  .make({
    ...switchAccountBehaviours,
    view: () => View.text(""),
  })
  .pipe(Component.provide(SignOut.live));

export class GetSigninMethods extends Query.Service<GetSigninMethods>()(
  "auth/GetSigninMethods",
  {
    args: {
      baseUrl: SigninPagePropsSchema.fields.baseUrl,
      projectId: SigninPagePropsSchema.fields.projectId,
      clientId: SigninPagePropsSchema.fields.clientId,
    },
    success: ExtraProjectAuthOptions,
    error: Schema.Literal("Unavailable"),
    staleTime: "1 minute",
  },
) {
  static live = GetSigninMethods.toLayer(({ baseUrl, projectId, clientId }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.authExtra.getProjectPublicConfig({
          query: { projectId, clientId, host: globalThis.location?.host },
        }),
      ),
      Effect.map((config) => config.authOptions),
      Effect.mapError(() => "Unavailable" as const),
    ),
  );
}

const Secrets = Schema.Redacted(SigninFields, { disallowJsonEncode: true });
const Issue = Schema.Literals([
  "email",
  "password",
  "code",
  "send",
  "reset",
  "sso",
  "failed",
  "credentials",
  "network",
  "rateLimited",
  "unavailable",
]).annotate({ identifier: "SigninIssue" });
const Model = Schema.Struct({
  step: SigninStep,
  email: Schema.String,
  providerId: Schema.optional(Schema.String),
  pending: Schema.Boolean,
  issue: Schema.optional(Issue),
  otpSentAt: Schema.optional(Schema.Number),
  resendSeconds: Schema.Number,
  codeRevision: Schema.Number,
  showCallbackError: Schema.Boolean,
  lastUsed: Schema.optional(Schema.String),
}).annotate({ identifier: "SigninPageModel" });
export type SigninModel = typeof Model.Type;
export const SigninMessage = UiSchema.TaggedEnum({
  Submitted: {
    intent: SigninIntent,
    fields: Secrets,
    locale: SigninPagePropsSchema.fields.locale,
    baseUrl: SigninPagePropsSchema.fields.baseUrl,
  },
  Back: {},
  MethodsChanged: {},
  LastUsedLoaded: { method: Schema.optional(Schema.String) },
  Failed: { issue: Schema.optional(Issue) },
  Discovered: { providerId: Schema.optional(Schema.String) },
  CodeSent: { sentAt: Schema.Number },
  Ticked: { now: Schema.Number },
  Navigated: { href: Schema.String, authenticated: Schema.Boolean },
  AccountSignedOut: {},
}).annotate({ identifier: "SigninPageMessage" });
const Events = UiSchema.TaggedEnum({
  Navigate: { href: Schema.String, authenticated: Schema.Boolean },
  StepChanged: {
    method: Schema.optional(Schema.Literals(["password", "emailOtp"])),
    email: Schema.String,
  },
}).annotate({ identifier: "SigninPageEvent" });

const requestIssue = (
  intent: typeof SigninIntent.Type,
  error: unknown,
): typeof Issue.Type => {
  if (error instanceof AuthTooManyRequests) return "rateLimited";
  if (error instanceof AuthInternalServerError) return "unavailable";
  if (HttpClientError.isHttpClientError(error)) {
    if (error.reason._tag === "TransportError") return "network";
    if (
      error.reason._tag === "StatusCodeError" &&
      error.reason.response.status === 429
    )
      return "rateLimited";
    return "unavailable";
  }
  if (
    intent === "password" &&
    (error instanceof AuthBadRequest || error instanceof AuthUnauthorized)
  )
    return "credentials";
  if (intent === "verifyCode" && error instanceof AuthBadRequest) return "code";
  return intent === "sendCode" || intent === "resendCode"
    ? "send"
    : intent === "resetPassword"
      ? "reset"
      : intent === "sso"
        ? "sso"
        : "failed";
};

export class RunSignin extends Command.Service<RunSignin>()("auth/RunSignin", {
  args: {
    ...SigninPagePropsSchema.fields,
    intent: SigninIntent,
    fields: Secrets,
    providerId: Schema.optional(Schema.String),
    otpSentAt: Schema.optional(Schema.Number),
  },
  success: SigninMessage,
}) {
  static live = RunSignin.toLayer(
    ({
      baseUrl,
      locale,
      intent,
      fields,
      oauthQuery,
      defaultRedirectTo,
      errorCallbackURL,
      socialCallbackURL,
      organizationSlug,
      search,
      providerId,
      otpSentAt,
    }) =>
      Effect.gen(function* () {
        const client = yield* authHttpClient(baseUrl, () => locale ?? "en");
        const { email, password, otp } = Redacted.value(fields);
        const address = email.trim();
        const signed = oauthQuery && Redacted.value(oauthQuery);
        const callbackURL = defaultRedirectTo ?? "/";
        if (intent === "continue") {
          const connection = yield* client.auth
            .getSsoConfig({
              query: { email: address, organizationSlug },
            })
            .pipe(
              Effect.timeoutOption("3 seconds"),
              Effect.map((result) =>
                result._tag === "Some" ? result.value : null,
              ),
              Effect.catch(() => Effect.succeed(null)),
            );
          return SigninMessage.Discovered({
            providerId: connection?.providerId,
          });
        }
        if (intent === "sendCode" || intent === "resendCode") {
          const now = yield* Clock.currentTimeMillis;
          if (
            shouldSendEmailOtp({
              sentAt: otpSentAt,
              now,
              resend: intent === "resendCode",
            })
          ) {
            yield* client.auth.sendVerificationOtp({
              payload: { email: address, type: "sign-in" },
            });
            return SigninMessage.CodeSent({
              sentAt: yield* Clock.currentTimeMillis,
            });
          }
          return SigninMessage.CodeSent({ sentAt: otpSentAt ?? now });
        }
        if (intent === "resetPassword") {
          const origin = globalThis.location?.origin;
          if (!origin) return SigninMessage.Failed({ issue: "reset" });
          yield* client.auth.requestPasswordReset({
            payload: {
              email: address,
              redirectTo: passwordResetCallbackUrl(
                search ?? "",
                origin,
                address,
              ),
            },
          });
          const confirmation = passwordResetConfirmationSearch(
            search ?? "",
            address,
            yield* Clock.currentTimeMillis,
          );
          return SigninMessage.Navigated({
            href: `/reset-password?${new URLSearchParams({ ...confirmation, resetSentAt: String(confirmation.resetSentAt) })}`,
            authenticated: false,
          });
        }
        if (intent === "verifyCode") {
          yield* client.auth.signInEmailOtp({
            payload: {
              email: address,
              otp: otp.trim(),
              name: address.split("@")[0],
            },
          });
          return SigninMessage.Navigated({
            href: callbackURL,
            authenticated: true,
          });
        }
        if (intent === "password") {
          const result = yield* client.auth.signInEmail({
            payload: {
              email: address,
              password,
              callbackURL,
              oauth_query: signed,
            },
          });
          return "twoFactorRedirect" in result && result.twoFactorRedirect
            ? SigninMessage.Navigated({
                href: `/2fa?${signed ?? new URLSearchParams({ callbackURL }).toString()}`,
                authenticated: false,
              })
            : SigninMessage.Navigated({
                href: result.url ?? callbackURL,
                authenticated: true,
              });
        }
        if (intent === "google") {
          const result = yield* client.auth.signInSocial({
            payload: {
              provider: "google",
              callbackURL: socialCallbackURL ?? callbackURL,
              errorCallbackURL,
              ...(signed
                ? { oauth_query: signed, additionalData: { query: signed } }
                : {}),
            },
          });
          return result.url
            ? SigninMessage.Navigated({
                href: result.url,
                authenticated: false,
              })
            : SigninMessage.Failed({});
        }
        if (intent !== "sso" || !providerId)
          return SigninMessage.Failed({ issue: "sso" });
        const result = yield* client.auth.signInSso({
          payload: {
            providerId,
            callbackURL: socialCallbackURL ?? callbackURL,
            errorCallbackURL,
          },
        });
        return result.url
          ? SigninMessage.Navigated({ href: result.url, authenticated: false })
          : SigninMessage.Failed({ issue: "sso" });
      }).pipe(
        Effect.catch((error) =>
          Effect.succeed(
            SigninMessage.Failed({ issue: requestIssue(intent, error) }),
          ),
        ),
      ),
  );
}

export const signinOptions = {
  name: "Signin",
  props: SigninPagePropsSchema,
  model: Model,
  message: SigninMessage,
  events: Events,
  restore: false,
} as const;
type M = SigninModel;
type Msg = typeof SigninMessage.Type;
type E = typeof Events.Type;
const update: (
  context: Component.Update<M, Msg, E, SigninPageProps>,
  message: Msg,
) => M | Component.Step<M, Msg, E, RunSignin> = Component.define(
  signinOptions,
).update({
  MethodsChanged: ($) => $.model,
  LastUsedLoaded: ($, { method }) => $.evolve({ lastUsed: method }),
  Back: ($) =>
    $.model.pending
      ? $.model
      : $.evolve({
          step: "email",
          issue: undefined,
          providerId: undefined,
          showCallbackError: false,
        }).emit(Events.StepChanged({ email: "" })),
  Ticked: ($, { now }) => {
    const resendSeconds =
      $.model.otpSentAt === undefined
        ? 0
        : emailOtpResendSeconds(
            $.model.otpSentAt + EMAIL_OTP_RESEND_COOLDOWN_SECONDS * 1000,
            now,
          );
    return resendSeconds === $.model.resendSeconds
      ? $.model
      : $.evolve({ resendSeconds });
  },
  Submitted: ($, { intent, fields, locale, baseUrl }) => {
    if ($.model.pending) return $.model;
    const { step } = $.model;
    const input = Redacted.value(fields);
    const email = intent === "continue" ? input.email.trim() : $.model.email;
    if (intent === "continue" && step !== "email") return $.model;
    if (intent === "choosePassword") {
      return step === "methods" || step === "code"
        ? $.evolve({ step: "password", issue: undefined }).emit(
            Events.StepChanged({ method: "password", email }),
          )
        : $.model;
    }
    if (intent !== "google" && !Schema.is(EmailAddress)(email))
      return $.evolve({ issue: "email" });
    if (
      (intent === "password" || intent === "resetPassword") &&
      step !== "password"
    )
      return $.model;
    if (intent === "password" && !input.password)
      return $.evolve({ issue: "password" });
    if (intent === "verifyCode" && step !== "code") return $.model;
    if (
      intent === "verifyCode" &&
      !Schema.is(VerificationCode)(input.otp.trim())
    )
      return $.evolve({ issue: "code" });
    if (intent === "sendCode" && step !== "methods" && step !== "password")
      return $.model;
    if (
      intent === "resendCode" &&
      (step !== "code" || $.model.resendSeconds > 0)
    )
      return $.model;
    if (intent === "sso" && !$.model.providerId) return $.model;
    const sameEmail = email === $.model.email;
    return $.evolve({
      pending: true,
      issue: undefined,
      showCallbackError: false,
      email,
      otpSentAt: sameEmail ? $.model.otpSentAt : undefined,
      resendSeconds: sameEmail ? $.model.resendSeconds : 0,
    }).run(
      RunSignin.make({
        ...$.props,
        baseUrl: baseUrl ?? $.props.baseUrl,
        intent,
        fields: Redacted.make({
          email,
          password: intent === "password" ? input.password : "",
          otp: intent === "verifyCode" ? input.otp : "",
        }),
        providerId: $.model.providerId,
        otpSentAt: sameEmail ? $.model.otpSentAt : undefined,
        locale: locale ?? $.props.locale,
      }),
    );
  },
  Failed: ($, { issue }) =>
    $.evolve({ pending: false, issue: issue ?? "failed" }),
  Discovered: ($, { providerId }) =>
    $.evolve({ pending: false, step: "methods", providerId }),
  CodeSent: ($, { sentAt }) =>
    $.evolve({
      pending: false,
      step: "code",
      otpSentAt: sentAt,
      resendSeconds: EMAIL_OTP_RESEND_COOLDOWN_SECONDS,
      codeRevision: $.model.codeRevision + 1,
    }).emit(Events.StepChanged({ method: "emailOtp", email: $.model.email })),
  Navigated: ($, { href, authenticated }) =>
    $.evolve({ pending: false }).emit(Events.Navigate({ href, authenticated })),
  AccountSignedOut: ($) => $.model,
});
const tick = Subscription.make(
  "auth/SigninResendClock",
  Stream.fromEffectRepeat(
    Effect.sleep("1 second").pipe(
      Effect.andThen(Clock.currentTimeMillis),
      Effect.map((now) => SigninMessage.Ticked({ now })),
    ),
  ),
);

const loadLastUsed = Subscription.make(
  "auth/SigninLastUsed",
  Stream.fromEffect(
    Effect.sync(() =>
      SigninMessage.LastUsedLoaded({ method: getLastUsedLoginMethod() }),
    ),
  ),
);

export const signinBehaviours = {
  init: ({ props }: { props: SigninPageProps }): M => {
    const email = props.initialEmail ?? "";
    const step = Schema.is(EmailAddress)(email)
      ? props.initialMethod === "password" &&
        props.methods?.emailPassword !== false
        ? "password"
        : props.initialMethod === "emailOtp" &&
            props.methods?.emailOtp !== false
          ? "code"
          : "email"
      : "email";
    return {
      step,
      email,
      pending: false,
      resendSeconds: 0,
      codeRevision: 0,
      showCallbackError: new URLSearchParams(props.search).has("error"),
    };
  },
  update,
  subscriptions: ({ model, props }: { model: M; props: SigninPageProps }) => [
    props.lastUsed === undefined && loadLastUsed,
    model.resendSeconds > 0 && tick,
  ],
};

export const resolveSigninCopy = (locale: "en" | "fr") =>
  defaultMessages[locale];

type Intent = typeof SigninIntent.Type;
export type SigninAction = {
  intent: Intent;
  label: string;
  variant: "default" | "outline" | "link";
  disabled: boolean;
  lastUsed?: boolean;
};

export const getSigninForm = (
  model: SigninModel,
  methods: typeof ExtraProjectAuthOptions.Type,
  props: SigninPageProps,
  locale: "en" | "fr",
) => {
  const text = resolveSigninCopy(locale);
  const { step, issue, pending } = model;
  const action = (
    intent: Intent,
    label: string,
    variant: SigninAction["variant"],
    disabled = pending,
  ): SigninAction => ({ intent, label, variant, disabled });
  const primary =
    step === "email"
      ? action("continue", text.continue, "default")
      : step === "password"
        ? action("password", text.title, "default")
        : step === "code"
          ? action("verifyCode", text.verify, "default")
          : undefined;
  const control =
    step === "email"
      ? {
          kind: "email" as const,
          label: text.email,
          value: model.email,
          invalid: issue === "email",
        }
      : step === "password"
        ? {
            kind: "password" as const,
            label: text.password,
            action: action("resetPassword", text.forgot, "link"),
          }
        : step === "code"
          ? {
              kind: "code" as const,
              label: text.code,
              revision: model.codeRevision,
              hint: text.expiry,
              action: action(
                "resendCode",
                model.resendSeconds > 0
                  ? text.countdown.replace(
                      "{seconds}",
                      String(model.resendSeconds),
                    )
                  : text.resend,
                "link",
                pending || model.resendSeconds > 0,
              ),
            }
          : undefined;
  const choices: SigninAction[] = [];
  const choice = (intent: Intent, label: string, method: string) =>
    choices.push({
      ...action(intent, label, "outline"),
      lastUsed:
        (step === "email" || step === "methods") &&
        method === (props.lastUsed ?? model.lastUsed),
    });
  if (methods.emailOtp && (step === "methods" || step === "password"))
    choice("sendCode", text.code, "email-otp");
  if (methods.emailPassword && (step === "methods" || step === "code"))
    choice("choosePassword", text.password, "email");
  if (
    methods.google &&
    (step === "email" || (!methods.emailPassword && !methods.emailOtp))
  )
    choice("google", step === "email" ? text.google : "Google", "google");
  if (step !== "email" && model.providerId)
    choice("sso", props.ssoLabel ?? text.sso, "sso");
  choices.sort(
    (left, right) =>
      Number(Boolean(right.lastUsed)) - Number(Boolean(left.lastUsed)),
  );

  const errors = {
    email: text.emailError,
    password: text.passwordError,
    code: text.codeError,
    send: text.sendError,
    reset: text.resetError,
    sso: text.ssoError,
    failed: text.failed,
    credentials: text.credentials,
    network: text.network,
    rateLimited: text.rateLimited,
    unavailable: text.unavailable,
  } satisfies Record<typeof Issue.Type, string>;
  return {
    primary,
    control,
    choices,
    error: issue
      ? errors[issue]
      : model.showCallbackError
        ? text.failed
        : undefined,
    separator: primary && choices.length > 0 ? text.or : undefined,
    noMethods: primary === undefined && choices.length === 0,
  };
};

export const signinSubmission = (
  form: ReturnType<typeof getSigninForm>,
  fields: Readonly<Record<string, unknown>>,
  locale: "en" | "fr",
  baseUrl?: string,
) => {
  const intent = Schema.decodeUnknownOption(SigninIntent)(
    fields.intent ?? form.primary?.intent,
  );
  if (intent._tag === "None") return undefined;
  const selected = [form.primary, form.control?.action, ...form.choices].find(
    (action) => action?.intent === intent.value && !action.disabled,
  );
  if (!selected) return undefined;
  const string = (value: unknown) =>
    Schema.is(Schema.String)(value) ? value : "";
  return SigninMessage.Submitted({
    intent: selected.intent,
    locale,
    baseUrl,
    fields: Redacted.make({
      email: string(fields.email),
      password: string(fields.password),
      otp: string(fields.otp),
    }),
  });
};
