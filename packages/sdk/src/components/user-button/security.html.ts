import { Button } from "@krak-stack/registry/effectcn/form";
import { KeyRound, Mail } from "@krak-stack/registry/lucide-effect";
import { googleLogoPaths } from "../google-logo.js";
import { cn } from "../utils.js";
import { accountSecurityClasses as classes } from "./classes.js";
import { BackButton } from "../back-button/html.js";
import { Clock, Effect, Redacted, Schema, Stream } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Query, Subscription, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import qrcode from "qrcode-generator";
import { LinkedAccount, TwoFactorEnableResponse } from "../../auth/schema.js";
import { ContactLocale } from "../../schema.js";
import { authHttpClient } from "../auth-client-api.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import { GetAuthSession } from "../auth-provider/index.js";
import { PasswordField } from "../password-field/html.js";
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
} from "./account-actions.js";
import { userButtonMessageFns, userButtonMessages } from "./messages.js";
import { userPanel, userTextField } from "./panel.html.js";
import { UserButtonPropsSchema } from "./schema.js";

const Account = LinkedAccount.mapFields(({ id, providerId, accountId }) => ({
  id,
  providerId,
  accountId,
})).annotate({ identifier: "UserSecurityLinkedAccount" });
const Setup = Schema.Redacted(TwoFactorEnableResponse);
const Secret = Schema.Redacted(Schema.String);
const Page = Schema.Literals([
  "overview",
  "change",
  "set",
  "revoke",
  "enable",
  "verify",
  "reset",
]);
const Failure = Schema.Literals([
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
const Props = Schema.Struct({
  baseUrl: UserButtonPropsSchema.fields.baseUrl,
  userId: Schema.String,
  email: Schema.String,
  locale: ContactLocale,
  messages: UserButtonPropsSchema.fields.messages,
  googleEnabled: Schema.Boolean,
  twoFactorEnabled: Schema.Boolean,
}).annotate({ identifier: "UserSecurityPanelProps" });

export class GetUserButtonAccounts extends Query.Service<GetUserButtonAccounts>()(
  "auth/GetUserButtonAccounts",
  {
    args: { baseUrl: Props.fields.baseUrl, userId: Props.fields.userId },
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

const Input = UiSchema.TaggedEnum({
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
      baseUrl: Props.fields.baseUrl,
      userId: Props.fields.userId,
      locale: Props.fields.locale,
      email: Props.fields.email,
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
          {
            verify: "verifyPassword",
            revoke: "revoke",
          },
        ).pipe(
          Effect.andThen(refreshAccounts),
          Effect.andThen(changed),
          Effect.as(Outcome.Done()),
          Effect.mapError((error) =>
            error.message === "verifyPassword"
              ? ("verifyPassword" as const)
              : ("revoke" as const),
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
}).annotate({ identifier: "UserSecurityPanelModel" });
const Message = UiSchema.TaggedEnum({
  Close: {},
  Back: {},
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

const qrPath = (value: string) => {
  const code = qrcode(0, "L");
  code.addData(value);
  code.make();
  const size = code.getModuleCount();
  const segments: string[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (code.isDark(y, x)) segments.push(`M${x + 4},${y + 4}h1v1h-1z`);
    }
  }
  return { size: size + 8, path: segments.join("") };
};

export const UserSecurityPanel = Html.component({
  name: "UserSecurityPanel",
  props: Props,
  model: Model,
  message: Message,
  events: Events,
  queries: {
    accounts: {
      query: GetUserButtonAccounts,
      args: ({ props }) => ({ baseUrl: props.baseUrl, userId: props.userId }),
      restore: false,
      dropPrevious: true,
    },
  },
  restore: false,
}).make({
  init: () => ({
    page: "overview",
    resetSentAt: null,
    resendSeconds: 0,
    revision: 0,
  }),
  subscriptions: ({ model }) => [model.resendSeconds > 0 && tick],
  update: ($, message) => {
    const model = $.model;
    switch (message._tag) {
      case "Close":
        return model.pending ? model : $.emit(Events.Closed());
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
  },
  view: (h, model) => {
    const m = userButtonMessageFns(
      userButtonMessages(h.props.messages, h.props.locale),
    );
    const accounts = AsyncResult.getOrElse(h.queries.accounts, () => null);
    const credential = accounts?.find(
      ({ providerId }) => providerId === "credential",
    );
    const google = accounts?.find(({ providerId }) => providerId === "google");
    const busy = model.pending !== undefined;
    const submit = (input: typeof Input.Type) => Message.Submit({ input });
    const reset = submit(Input.Reset());
    const textSubmit = m.user_form_submit();
    const action = (
      label: string,
      onPress: typeof Message.Type,
      disabled = busy,
    ) =>
      Button(h, {
        props: { type: "button", disabled },
        variant: "outline",
        onPress,
      }).children(label);
    const password = (name: string, label: string, current: boolean) =>
      PasswordField(h, {
        key: name,
        props: {
          name,
          label,
          disabled: busy,
          required: true,
          autoComplete: current ? "current-password" : "new-password",
          recovery: current
            ? { label: m.sign_in_forgot_password() }
            : undefined,
        },
        onEmit: { RecoveryRequested: () => reset },
      });
    const form = (
      label: string,
      input: (fields: Readonly<Record<string, string>>) => typeof Input.Type,
      ...fields: View.Children<typeof Message.Type, never>
    ) =>
      h.form
        .key(`${model.page}-${model.revision}`)
        .class("grid max-w-md gap-3")
        .attr("aria-busy", busy ? "true" : "false")
        .on("submit", ({ fields }) => submit(input(fields)))
        .children(
          ...fields,
          Button(h, { props: { type: "submit", disabled: busy } }).children(
            label,
          ),
        );
    const required = (fields: Readonly<Record<string, string>>, name: string) =>
      Redacted.make(fields[name] ?? "");
    const possiblePassword = (fields: Readonly<Record<string, string>>) =>
      credential ? required(fields, "password") : undefined;
    const providerName = (account: typeof Account.Type) =>
      account.providerId === "google"
        ? m.user_account_google_title()
        : m.user_account_password_title();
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
    } satisfies Record<typeof Failure.Type, () => string>;
    const twoFactorEnabled =
      model.notice !== "disabled" &&
      (model.notice === "enabled" || h.props.twoFactorEnabled);
    const header =
      model.page === "change"
        ? [
            m.user_account_password_change_title(),
            m.user_account_password_change_description(),
          ]
        : model.page === "set"
          ? [
              m.user_account_password_set(),
              m.user_account_password_description(),
            ]
          : model.page === "revoke" && model.account
            ? [
                m.user_account_revoke(),
                m.user_account_revoke_description({
                  provider: providerName(model.account),
                }),
              ]
            : model.page === "enable" || model.page === "verify"
              ? [m.user_two_factor_title(), m.user_two_factor_description()]
              : model.page === "reset"
                ? [
                    m.user_password_reset_title(),
                    m.user_password_reset_description(),
                  ]
                : [m.user_security_title(), m.user_security_description()];
    const accountRow = (
      icon: View.Content<typeof Message.Type>,
      title: string,
      description: string,
      status: string | undefined,
      connected: boolean,
      ...actions: View.Children<typeof Message.Type, never>
    ) =>
      h.div
        .class(cn(classes.row, classes.card))
        .children(
          h.div
            .class(classes.identity)
            .children(
              h.span.class(classes.icon).children(icon),
              h.div
                .class("min-w-0")
                .children(
                  h.div
                    .class(classes.label)
                    .children(
                      h.p.class("font-medium").children(title),
                      status &&
                        h.span
                          .class(
                            cn(
                              "rounded-full px-2 py-0.5 text-xs font-medium",
                              connected
                                ? "bg-primary text-primary-foreground"
                                : "bg-secondary text-secondary-foreground",
                            ),
                          )
                          .children(status),
                    ),
                  h.p.class(classes.description).children(description),
                ),
            ),
          actions.length > 0 &&
            h.div.class(classes.actions).children(...actions),
        );
    const overview = h.div.class(classes.section).children(
      h.div
        .class(classes.heading)
        .children(
          h.h2.class(classes.title).children(m.user_accounts_title()),
          h.p
            .class(classes.description)
            .children(m.user_accounts_description()),
        ),
      accountRow(
        Mail(h, { size: 20 }),
        m.user_account_email_otp_title(),
        m.user_account_email_otp_description(),
        m.user_account_email_otp_status(),
        true,
      ),
      accounts
        ? accountRow(
            KeyRound(h, { size: 20 }),
            m.user_account_password_title(),
            credential
              ? m.user_account_password_connected_description()
              : m.user_account_password_description(),
            credential ? m.user_account_connected() : undefined,
            Boolean(credential),
            credential
              ? action(
                  m.user_account_change(),
                  Message.Open({ page: "change" }),
                )
              : action(
                  m.user_account_password_setup(),
                  Message.Open({ page: "set" }),
                ),
            credential &&
              action(
                m.user_account_revoke(),
                Message.Open({ page: "revoke", account: credential }),
              ),
          )
        : h.p
            .attr(
              "role",
              AsyncResult.isFailure(h.queries.accounts) ? "alert" : "status",
            )
            .children(
              AsyncResult.isFailure(h.queries.accounts)
                ? m.user_accounts_load_error()
                : m.user_loading(),
            ),
      accounts &&
        (h.props.googleEnabled || google) &&
        accountRow(
          h.svg
            .class("size-5")
            .attrs({ viewBox: "0 0 24 24", "aria-hidden": "true" })
            .children(
              googleLogoPaths.map((path) => h.path.key(path.fill).attrs(path)),
            ),
          m.user_account_google_title(),
          m.user_account_google_description(),
          google ? m.user_account_connected() : m.user_account_not_connected(),
          Boolean(google),
          google
            ? action(
                m.user_account_revoke(),
                Message.Open({ page: "revoke", account: google }),
              )
            : action(m.user_account_google_connect(), submit(Input.Link())),
        ),
      h.hr.class("border-border"),
      h.section
        .class(classes.section)
        .children(
          h.div
            .class(classes.sectionHeader)
            .children(
              h.div
                .class(classes.heading)
                .children(
                  h.h2.class(classes.title).children(m.user_two_factor_title()),
                  h.p
                    .class(classes.description)
                    .children(m.user_two_factor_description()),
                ),
              h.span
                .class(
                  cn(
                    "w-fit rounded-full px-2 py-0.5 text-xs font-medium",
                    twoFactorEnabled
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground",
                  ),
                )
                .children(
                  twoFactorEnabled
                    ? m.user_two_factor_enabled()
                    : m.user_two_factor_disabled(),
                ),
            ),
          !twoFactorEnabled &&
            action(
              m.user_two_factor_enable_submit(),
              credential
                ? Message.Open({ page: "enable" })
                : submit(Input.Enable({})),
              !accounts || busy,
            ),
          accounts &&
            twoFactorEnabled &&
            form(
              credential ? m.user_confirm_password() : textSubmit,
              (fields) => Input.Disable({ password: possiblePassword(fields) }),
              credential && password("password", m.user_field_password(), true),
            ),
        ),
    );
    const setup = model.setup && Redacted.value(model.setup);
    const verify = () => {
      if (!setup) return null;
      const qr = qrPath(setup.totpURI);
      return h.div.class("grid gap-4").children(
        h.svg
          .attrs({
            role: "img",
            "aria-label": m.user_two_factor_scan_title(),
            viewBox: `0 0 ${qr.size} ${qr.size}`,
            "shape-rendering": "crispEdges",
          })
          .class("size-44 bg-white")
          .children(h.path.attrs({ d: qr.path, fill: "black" })),
        h.p
          .class("text-muted-foreground text-sm")
          .children(m.user_two_factor_scan_description()),
        h.ul
          .class(
            "grid gap-2 rounded-md border p-3 font-mono text-sm sm:grid-cols-2",
          )
          .children(
            setup.backupCodes.map((code, index) =>
              h.li.key(String(index)).children(code),
            ),
          ),
        h.p
          .class("text-muted-foreground text-sm")
          .children(m.user_two_factor_backup_codes_warning()),
        form(
          textSubmit,
          (fields) => Input.Verify({ code: required(fields, "code") }),
          userTextField(
            h,
            m.user_two_factor_code(),
            {
              name: "code",
              autocomplete: "one-time-code",
              inputmode: "numeric",
              required: "",
            },
            { disabled: busy },
          ),
        ),
      );
    };
    const content = (() => {
      switch (model.page) {
        case "overview":
          return overview;
        case "verify":
          return verify();
        case "change":
          return form(
            m.user_account_password_change_submit(),
            (fields) =>
              Input.Change({
                current: required(fields, "current"),
                next: required(fields, "next"),
              }),
            password("current", m.user_account_current_password(), true),
            password("next", m.user_account_new_password(), false),
          );
        case "set":
          return form(
            m.user_account_password_set(),
            (fields) => Input.Set({ password: required(fields, "password") }),
            password("password", m.user_account_new_password(), false),
          );
        case "enable":
          return form(
            m.user_confirm_password(),
            (fields) => Input.Enable({ password: possiblePassword(fields) }),
            credential && password("password", m.user_field_password(), true),
          );
        case "revoke": {
          const account = model.account;
          return (
            account &&
            form(
              credential
                ? m.user_confirm_password()
                : m.user_account_confirm_revoke(),
              (fields) =>
                Input.Revoke({ account, password: possiblePassword(fields) }),
              credential && password("password", m.user_field_password(), true),
            )
          );
        }
        case "reset":
          return action(
            model.resendSeconds > 0
              ? m.user_password_reset_countdown({
                  seconds: model.resendSeconds,
                })
              : m.user_password_reset_resend(),
            reset,
            busy || model.resendSeconds > 0,
          );
      }
    })();
    return userPanel(h, {
      title: header[0] ?? "",
      description: header[1] ?? "",
      closeLabel: m.user_account_cancel(),
      close: busy ? undefined : Message.Close(),
      back:
        model.page === "overview"
          ? undefined
          : BackButton(h, {
              label: m.user_account_back(),
              disabled: busy,
              onPress: Message.Back(),
            }),
      children: h.div.class("grid gap-4").children(
        model.pending === "Reset" &&
          h.p.attr("role", "status").children(m.user_password_reset_sending()),
        model.issue &&
          h.p
            .attr("role", "alert")
            .class("text-destructive text-sm")
            .children(issue[model.issue]()),
        model.notice &&
          h.p
            .attr("role", "status")
            .class("text-sm")
            .children(
              model.notice === "changed"
                ? m.user_account_password_change_success()
                : model.notice === "disabled"
                  ? m.user_two_factor_disabled_message()
                  : m.user_two_factor_enabled_message(),
            ),
        content,
      ),
    });
  },
});
