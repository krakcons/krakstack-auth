import { Clock, Effect, Redacted, Schema, Stream } from "effect";
import { Command, Component, Query, Subscription, UiSchema } from "effect/ui";
import { LinkedAccount, TwoFactorEnableResponse } from "../../auth/schema.js";
import { AsyncResult } from "effect/reactivity";
import { authHttpClient } from "../auth-client-api.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import { GetAuthSession } from "../auth-provider/index.js";
import {
  passwordResetResendSeconds,
  requestPasswordResetEmail,
} from "../password-reset.js";
import {
  changeUserPassword,
  disableUserTotp,
  enableUserTotp,
  linkUserGoogle,
  revokeUserAccount,
  setUserPassword,
  verifyUserTotp,
} from "../user-button/account-actions.js";
import { UserSecuritySettingsDialogPropsSchema } from "./schema.js";
import type { UserSecuritySettingsDialogProps } from "./schema.js";
import {
  userButtonMessageFns,
  userButtonMessages,
} from "../user-button/messages.js";

export const Account = LinkedAccount.mapFields(
  ({ id, providerId, accountId }) => ({
    id,
    providerId,
    accountId,
  }),
).annotate({ identifier: "UserSecurityLinkedAccount" });
const Setup = Schema.Redacted(TwoFactorEnableResponse);
const Secret = Schema.Redacted(Schema.String);
const Page = Schema.Literals([
  "overview",
  "change",
  "revoke",
  "enable",
  "verify",
  "reset",
]);
const Section = Schema.Literals(["password", "google", "twoFactor"]);
export type SecuritySection = typeof Section.Type;
export const Failure = Schema.Literals([
  "change",
  "set",
  "revoke",
  "verifyPassword",
  "link",
  "enable",
  "verify",
  "disable",
  "reset",
]);
export class GetUserButtonAccounts extends Query.Service<GetUserButtonAccounts>()(
  "auth/GetUserButtonAccounts",
  {
    args: {
      baseUrl: UserSecuritySettingsDialogPropsSchema.fields.baseUrl,
      userId: UserSecuritySettingsDialogPropsSchema.fields.userId,
    },
    success: Schema.Array(Account),
    error: Schema.Literal("Unavailable"),
    persist: false,
    staleTime: "0 seconds",
  },
) {
  static live = this.toLayer(({ baseUrl }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) => client.auth.listAccounts()),
      Effect.mapError(() => "Unavailable" as const),
    ),
  );
}

export const Input = UiSchema.TaggedEnum({
  Change: { current: Secret, next: Secret },
  Set: { password: Secret },
  Revoke: { account: Account, password: Schema.optional(Secret) },
  Link: {},
  Enable: { password: Schema.optional(Secret) },
  Verify: { code: Secret },
  Disable: { password: Schema.optional(Secret) },
  Reset: {},
});
const Outcome = UiSchema.TaggedEnum({
  Done: {},
  Setup: { setup: Setup },
  ResetSent: { sentAt: Schema.Finite },
});
const passwordValue = (value: typeof Secret.Type | undefined) =>
  value && Redacted.value(value);

export class RunUserButtonSecurity extends Command.Service<RunUserButtonSecurity>()(
  "auth/RunUserButtonSecurity",
  {
    args: {
      baseUrl: UserSecuritySettingsDialogPropsSchema.fields.baseUrl,
      userId: UserSecuritySettingsDialogPropsSchema.fields.userId,
      locale: UserSecuritySettingsDialogPropsSchema.fields.locale,
      email: UserSecuritySettingsDialogPropsSchema.fields.email,
      input: Input,
    },
    success: Outcome,
    error: Failure,
  },
) {
  static live = this.toLayer(({ baseUrl, userId, locale, email, input }) => {
    const refreshAccounts = GetUserButtonAccounts.invalidate({
      baseUrl,
      userId,
    });
    const refreshSession = GetAuthSession.invalidate({ baseUrl });
    const changed = Effect.sync(notifyAuthChange);
    switch (input._tag) {
      case "Change":
        return changeUserPassword(
          Redacted.value(input.current),
          Redacted.value(input.next),
          baseUrl,
        ).pipe(
          Effect.andThen(changed),
          Effect.as(Outcome.Done()),
          Effect.mapError(() => "change" as const),
        );
      case "Set":
        return setUserPassword(Redacted.value(input.password), baseUrl).pipe(
          Effect.andThen(refreshAccounts),
          Effect.andThen(changed),
          Effect.as(Outcome.Done()),
          Effect.mapError(() => "set" as const),
        );
      case "Revoke":
        return revokeUserAccount(
          input.account,
          passwordValue(input.password),
          baseUrl,
        ).pipe(
          Effect.andThen(refreshAccounts),
          Effect.andThen(changed),
          Effect.as(Outcome.Done()),
          Effect.mapError((error) =>
            error === "verifyPassword" ? error : ("revoke" as const),
          ),
        );
      case "Link":
        return Effect.gen(function* () {
          const location = globalThis.window?.location;
          const result = yield* linkUserGoogle(
            location?.href ?? new URL("/", baseUrl).href,
            baseUrl,
          );
          yield* refreshAccounts;
          yield* changed;
          const target = result.url;
          if (location && target) {
            const url = yield* Effect.try(() => new URL(target, location.href));
            if (url.protocol !== "https:" && url.protocol !== "http:")
              return yield* Effect.fail("link" as const);
            yield* Effect.try(() => location.assign(url.href));
          }
          return Outcome.Done();
        }).pipe(Effect.mapError(() => "link" as const));
      case "Enable":
        return enableUserTotp(passwordValue(input.password), baseUrl).pipe(
          Effect.map((setup) => Outcome.Setup({ setup: Redacted.make(setup) })),
          Effect.mapError(() => "enable" as const),
        );
      case "Verify":
        return verifyUserTotp(Redacted.value(input.code), baseUrl).pipe(
          Effect.andThen(refreshSession),
          Effect.andThen(changed),
          Effect.as(Outcome.Done()),
          Effect.mapError(() => "verify" as const),
        );
      case "Disable":
        return disableUserTotp(passwordValue(input.password), baseUrl).pipe(
          Effect.andThen(refreshSession),
          Effect.andThen(changed),
          Effect.as(Outcome.Done()),
          Effect.mapError(() => "disable" as const),
        );
      case "Reset":
        return Effect.gen(function* () {
          const origin = globalThis.window?.location.origin ?? baseUrl;
          if (!origin) return yield* Effect.fail("reset" as const);
          yield* requestPasswordResetEmail({
            baseUrl,
            locale: () => locale,
            email,
            redirectTo: new URL("/reset-password", origin).href,
          });
          const sentAt = yield* Clock.currentTimeMillis;
          return Outcome.ResetSent({ sentAt });
        }).pipe(Effect.mapError(() => "reset" as const));
    }
  });
}

const Model = Schema.Struct({
  section: Schema.optional(Section),
  page: Page,
  pending: Schema.optional(
    Schema.Literals([
      "Change",
      "Set",
      "Revoke",
      "Link",
      "Enable",
      "Verify",
      "Disable",
      "Reset",
    ]),
  ),
  issue: Schema.optional(Failure),
  notice: Schema.optional(Schema.Literals(["changed", "disabled", "enabled"])),
  account: Schema.optional(Account),
  setup: Schema.optional(Setup),
  resetSentAt: Schema.NullOr(Schema.Finite),
  resetReturnPage: Schema.optional(Page),
  resendSeconds: Schema.Int,
  revision: Schema.Int,
  twoFactorEnabled: Schema.optional(Schema.Boolean),
}).annotate({ identifier: "UserSecuritySettingsModel" });
export const Message = UiSchema.TaggedEnum({
  Close: {},
  Back: {},
  SectionToggled: { section: Section, open: Schema.Boolean },
  Open: { page: Page, account: Schema.optional(Account) },
  Submit: { input: Input },
  Succeeded: { outcome: Outcome },
  Failed: { issue: Failure },
  Tick: { now: Schema.Finite },
});
const Events = UiSchema.TaggedEnum({ Closed: {} });
const tick = Subscription.make(
  "auth/UserButtonPasswordResetClock",
  Stream.fromEffectRepeat(
    Effect.sleep("1 second").pipe(
      Effect.andThen(Clock.currentTimeMillis),
      Effect.map((now) => Message.Tick({ now })),
    ),
  ),
);

export const userSecuritySettingsOptions = {
  name: "UserSecuritySettings",
  props: UserSecuritySettingsDialogPropsSchema,
  model: Model,
  message: Message,
  events: Events,
  queries: {
    accounts: {
      query: GetUserButtonAccounts,
      args: ({ props }: { props: UserSecuritySettingsDialogProps }) => ({
        baseUrl: props.baseUrl,
        userId: props.userId,
      }),
      restore: false,
      dropPrevious: true,
    },
  },
  restore: false,
} as const;

type SecurityModel = typeof Model.Type;
type SecurityMessage = typeof Message.Type;
type SecurityEvent = typeof Events.Type;
type SecurityBehaviours = {
  init: () => SecurityModel;
  subscriptions: (context: {
    model: SecurityModel;
  }) => ReadonlyArray<Subscription.Subscription<SecurityMessage> | false>;
  update: (
    context: Component.Update<
      SecurityModel,
      SecurityMessage,
      SecurityEvent,
      UserSecuritySettingsDialogProps,
      { readonly accounts: Component.QueryOne<typeof GetUserButtonAccounts> }
    >,
    message: SecurityMessage,
  ) =>
    | SecurityModel
    | Component.Step<
        SecurityModel,
        SecurityMessage,
        SecurityEvent,
        RunUserButtonSecurity
      >;
};

export const userSecuritySettingsLayers = [
  GetUserButtonAccounts.live,
  RunUserButtonSecurity.live,
] as const;

export const userSecuritySettingsBehaviours: SecurityBehaviours = {
  init: () => ({
    page: "overview" as const,
    resetSentAt: null,
    resendSeconds: 0,
    revision: 0,
  }),
  subscriptions: ({ model }: { model: SecurityModel }) => [
    model.resendSeconds > 0 && tick,
  ],
  update: Component.define(userSecuritySettingsOptions).update(($, message) => {
    const model = $.model;
    switch (message._tag) {
      case "Close":
        return model.pending ? model : $.emit(Events.Closed());
      case "SectionToggled": {
        if (
          model.pending ||
          (!message.open && model.section !== message.section)
        )
          return model;
        const section = message.open ? message.section : undefined;
        if (section === model.section) return model;
        return {
          ...model,
          section,
          page: "overview",
          setup: undefined,
          account: undefined,
          resetReturnPage: undefined,
          issue: undefined,
          notice: undefined,
        };
      }
      case "Back":
        if (model.page === "reset" && !model.pending)
          return {
            ...model,
            page: model.resetReturnPage ?? "overview",
            resetReturnPage: undefined,
            issue: undefined,
          };
        return model.pending
          ? model
          : {
              ...model,
              page: "overview",
              setup: undefined,
              account: undefined,
              notice: undefined,
              issue: undefined,
            };
      case "Open":
        return model.pending
          ? model
          : {
              ...model,
              page: message.page,
              account: message.account,
              notice: undefined,
              issue: undefined,
            };
      case "Tick":
        return {
          ...model,
          resendSeconds: passwordResetResendSeconds(
            model.resetSentAt,
            message.now,
          ),
        };
      case "Submit": {
        const input = message.input;
        if (model.pending) return model;
        const accounts = AsyncResult.getOrElse($.queries.accounts, () => undefined);
        const credential = accounts?.some(
          ({ providerId }) => providerId === "credential",
        );
        const nonEmpty = (secret: typeof Secret.Type | undefined) =>
          secret !== undefined &&
          Schema.is(Schema.NonEmptyString)(Redacted.value(secret));
        const issue =
          input._tag === "Change" &&
          (!nonEmpty(input.current) || !nonEmpty(input.next))
            ? "change"
            : input._tag === "Set" && !nonEmpty(input.password)
              ? "set"
              : input._tag === "Verify" && !nonEmpty(input.code)
                ? "verify"
                : (input._tag === "Revoke" ||
                      input._tag === "Enable" ||
                      input._tag === "Disable") &&
                    (!accounts ||
                      (credential && !nonEmpty(input.password)))
                  ? input._tag === "Revoke"
                    ? "verifyPassword"
                    : input._tag === "Enable"
                      ? "enable"
                      : "disable"
                  : undefined;
        if (issue) return { ...model, issue };
        const resetState =
          input._tag === "Reset" && model.page !== "reset"
            ? { resetReturnPage: model.page, page: "reset" as const }
            : {};
        if (input._tag === "Reset" && model.resendSeconds > 0)
          return { ...model, ...resetState, page: "reset" };
        const { baseUrl, userId, locale, email } = $.props;
        return $.set({
          ...model,
          ...resetState,
          pending: input._tag,
          issue: undefined,
          notice: undefined,
        }).run(
          RunUserButtonSecurity.make({
            baseUrl,
            userId,
            locale,
            email,
            input,
          }).pipe(
            Command.match({
              onSuccess: (outcome) => Message.Succeeded({ outcome }),
              onFailure: (issue) => Message.Failed({ issue }),
            }),
          ),
        );
      }
      case "Failed":
        return { ...model, pending: undefined, issue: message.issue };
      case "Succeeded": {
        const next = {
          ...model,
          pending: undefined,
          revision: model.revision + 1,
        };
        switch (message.outcome._tag) {
          case "Setup":
            return { ...next, page: "verify", setup: message.outcome.setup };
          case "ResetSent":
            return {
              ...next,
              page: "reset",
              resetSentAt: message.outcome.sentAt,
              resendSeconds: passwordResetResendSeconds(
                message.outcome.sentAt,
                message.outcome.sentAt,
              ),
            };
          case "Done":
            return model.pending === "Change"
              ? { ...next, notice: "changed" }
              : {
                  ...next,
                  page: "overview",
                  setup: undefined,
                  account: undefined,
                  twoFactorEnabled:
                    model.pending === "Verify"
                      ? true
                      : model.pending === "Disable"
                        ? false
                        : model.twoFactorEnabled,
                  notice:
                    model.pending === "Verify"
                      ? "enabled"
                      : model.pending === "Disable"
                        ? "disabled"
                        : undefined,
                };
        }
      }
    }
  }),
};

export const securityCopy = (props: UserSecuritySettingsDialogProps) =>
  userButtonMessageFns(userButtonMessages(props.messages, props.locale));

export const securityText = (
  model: SecurityModel,
  m: ReturnType<typeof securityCopy>,
) => {
  const providerName = (account: typeof Account.Type) =>
    account.providerId === "google"
      ? m.user_account_google_title()
      : account.providerId === "credential"
        ? m.user_account_password_title()
        : account.providerId;
  const issue = {
    change: m.user_account_password_change_error,
    set: m.user_account_password_set_error,
    revoke: m.user_account_revoke_error,
    verifyPassword: m.user_account_password_verify_error,
    link: m.user_account_google_link_error,
    enable: m.user_two_factor_enable_error,
    verify: m.user_two_factor_verify_error,
    disable: m.user_two_factor_disable_error,
    reset: m.user_password_reset_error,
  };
  const heading = (() => {
    switch (model.page) {
      case "change":
        return [
          m.user_account_password_change_title(),
          m.user_account_password_change_description(),
        ];
      case "revoke":
        if (model.account)
          return [
            m.user_account_revoke(),
            m.user_account_revoke_description({
              provider: providerName(model.account),
            }),
          ];
        break;
      case "enable":
      case "verify":
        return [m.user_two_factor_title(), m.user_two_factor_description()];
      case "reset":
        return [
          m.user_password_reset_title(),
          m.user_password_reset_description(),
        ];
    }
    return [m.user_security_title(), m.user_security_description()];
  })();
  return {
    title: heading[0] ?? "",
    description: heading[1] ?? "",
    issue: model.issue && issue[model.issue](),
    notice:
      model.notice === "changed"
        ? m.user_account_password_change_success()
        : model.notice === "disabled"
          ? m.user_two_factor_disabled_message()
          : model.notice === "enabled"
            ? m.user_two_factor_enabled_message()
            : undefined,
  };
};
