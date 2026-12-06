import { Button } from "@/components/effectcn/button";
import {
  ChevronDown,
  KeyRound,
  Mail,
  ShieldCheck,
} from "@krak-stack/registry/lucide-effect";
import { googleLogoPaths } from "../google-logo.js";
import { cn } from "../utils.js";
import { accountSecurityClasses as classes } from "../user-button/classes.js";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, UiSchema, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Collapsible } from "effect/ui/kit";
import { QRCode } from "@krak-stack/registry/qr-code/html";
import { PasswordInput } from "../password-input/html.js";
import { userTextField } from "../user-button/panel.html.js";
import { GetAuthSession } from "../auth-provider/index.js";
import {
  selfServiceHtmlIdentity,
  selfServiceQueries,
  selfServiceReads,
} from "../user-button/self-service.html.js";
import { UserSecuritySettingsPropsSchema } from "./schema.js";
import {
  Input,
  Message,
  securityCopy,
  securityText,
  userSecuritySettingsOptions,
  userSecuritySettingsBehaviours,
  userSecuritySettingsLayers,
  type SecuritySection,
} from "./index.js";
import { securitySectionClasses as disclosure } from "./classes.js";
export type { UserSecuritySettingsProps } from "./schema.js";
export { GetUserButtonAccounts, RunUserButtonSecurity } from "./index.js";

export const UserSecuritySettingsFields = Html.component(
  userSecuritySettingsOptions,
).make({
  ...userSecuritySettingsBehaviours,
  view: (h, model) => {
    const m = securityCopy(h.props);
    const text = securityText(model, m);
    const accounts = AsyncResult.getOrElse(h.queries.accounts, () => undefined);
    const accountsFailed = AsyncResult.isFailure(h.queries.accounts);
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
      PasswordInput(h, {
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
        .attr("novalidate", "")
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
    const twoFactorEnabled = model.twoFactorEnabled ?? h.props.twoFactorEnabled;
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
    const loading =
      !accounts &&
      h.p
        .class(classes.description)
        .attr("role", accountsFailed ? "alert" : "status")
        .children(
          accountsFailed
            ? m.user_accounts_load_error()
            : m.user_loading(),
        );
    const passwordOverview = !accounts
      ? loading
      : credential
        ? h.div
            .class(classes.actions)
            .children(
              action(m.user_account_change(), Message.Open({ page: "change" })),
              action(
                m.user_account_revoke(),
                Message.Open({ page: "revoke", account: credential }),
              ),
            )
        : form(
            m.user_account_password_set(),
            (fields) => Input.Set({ password: required(fields, "password") }),
            password("password", m.user_account_new_password(), false),
          );
    const twoFactorOverview = !accounts
      ? loading
      : twoFactorEnabled
        ? form(
            credential ? m.user_confirm_password() : textSubmit,
            (fields) => Input.Disable({ password: possiblePassword(fields) }),
            credential && password("password", m.user_field_password(), true),
          )
        : h.div.children(
            action(
              m.user_two_factor_enable_submit(),
              credential
                ? Message.Open({ page: "enable" })
                : submit(Input.Enable({})),
            ),
          );
    const setup = model.setup && Redacted.value(model.setup);
    const verify = () => {
      if (!setup) return null;
      return h.div.class("grid gap-4").children(
        QRCode(h, {
          props: {
            value: Redacted.make(setup.totpURI),
            label: m.user_two_factor_scan_title(),
          },
        }),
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
    const flow = (() => {
      switch (model.page) {
        case "overview":
          return null;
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
    const section = (
      id: SecuritySection,
      icon: View.Content<typeof Message.Type>,
      title: string,
      description: string,
      status: string | undefined,
      active: boolean,
      overview: View.Content<typeof Message.Type> | false,
    ) => {
      const open = model.section === id;
      return Collapsible(h, {
        key: id,
        props: { open, disabled: busy },
        onEmit: (event) =>
          event._tag === "Toggled"
            ? Message.SectionToggled({ section: id, open: event.open })
            : undefined,
        view: (parts) =>
          parts.root(h.div.class(disclosure.root)).children(
            parts
              .trigger(
                h.button
                  .class(disclosure.trigger)
                  .attr("aria-label", status ? `${title}: ${status}` : title),
              )
              .children(
                h.span.class(classes.icon).children(icon),
                h.span
                  .class("min-w-0 flex-1")
                  .children(
                    h.span
                      .class(classes.label)
                      .children(
                        h.span.class("font-medium").children(title),
                        status &&
                          h.span
                            .class(
                              "inline-flex h-5 w-fit shrink-0 items-center rounded-full px-2 text-xs font-medium whitespace-nowrap",
                              active
                                ? "bg-primary text-primary-foreground"
                                : "bg-secondary text-secondary-foreground",
                            )
                            .children(status),
                      ),
                    h.span.class(classes.description).children(description),
                  ),
                h.span
                  .attr("aria-hidden", "true")
                  .class(disclosure.chevron)
                  .children(ChevronDown(h, { size: 16 })),
              ),
            parts
              .panel(h.div.class(disclosure.panel))
              ?.children(
                open &&
                  h.div
                    .class(disclosure.content)
                    .children(
                      model.page !== "overview" &&
                        h.header
                          .class("grid gap-2")
                          .children(
                            h.h3.class("font-medium").children(text.title),
                            h.p
                              .class(classes.description)
                              .children(text.description),
                          ),
                      model.pending === "Reset" &&
                        h.p
                          .attr("role", "status")
                          .children(m.user_password_reset_sending()),
                      text.issue &&
                        h.p
                          .attr("role", "alert")
                          .class("text-destructive text-sm")
                          .children(text.issue),
                      text.notice &&
                        h.p
                          .attr("role", "status")
                          .class("text-sm")
                          .children(text.notice),
                      model.page === "overview" ? overview : flow,
                      model.page !== "overview" &&
                        h.div.children(
                          action(
                            model.page === "reset" &&
                              model.resetReturnPage !== "overview"
                              ? m.user_account_back()
                              : m.user_account_cancel(),
                            Message.Back(),
                          ),
                        ),
                    ),
              ),
          ),
      });
    };
    return h.div.class(classes.section).children(
      h.section.class(disclosure.content).children(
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
        section(
          "password",
          KeyRound(h, { size: 20 }),
          m.user_account_password_title(),
          credential
            ? m.user_account_password_connected_description()
            : m.user_account_password_description(),
          accounts
            ? credential
              ? m.user_account_connected()
              : m.user_account_not_connected()
            : undefined,
          Boolean(credential),
          passwordOverview,
        ),
        accounts &&
          (h.props.googleEnabled || google) &&
          section(
            "google",
            h.svg
              .class("size-5")
              .attrs({ viewBox: "0 0 24 24", "aria-hidden": "true" })
              .children(
                googleLogoPaths.map((path) =>
                  h.path.key(path.fill).attrs(path),
                ),
              ),
            m.user_account_google_title(),
            m.user_account_google_description(),
            google
              ? m.user_account_connected()
              : m.user_account_not_connected(),
            Boolean(google),
            google
              ? action(
                  m.user_account_revoke(),
                  Message.Open({ page: "revoke", account: google }),
                )
              : action(m.user_account_google_connect(), submit(Input.Link())),
          ),
      ),
      h.hr.class("border-border"),
      h.section
        .class(disclosure.content)
        .children(
          h.div
            .class(classes.heading)
            .children(
              h.h2.class(classes.title).children(m.user_two_factor_title()),
              h.p
                .class(classes.description)
                .children(m.user_two_factor_section_description()),
            ),
          section(
            "twoFactor",
            ShieldCheck(h, { size: 20 }),
            m.user_two_factor_authenticator_app(),
            m.user_two_factor_description(),
            twoFactorEnabled
              ? m.user_two_factor_enabled()
              : m.user_two_factor_disabled(),
            twoFactorEnabled,
            twoFactorOverview,
          ),
        ),
    );
  },
});

const Events = UiSchema.TaggedEnum({ Closed: {} });
const HostMessage = UiSchema.TaggedEnum({ Close: {} });

export const UserSecuritySettings = Html.component({
  name: "SignedInUserSecuritySettings",
  props: UserSecuritySettingsPropsSchema,
  model: Schema.Null,
  message: HostMessage,
  events: Events,
  reads: selfServiceReads,
  queries: selfServiceQueries,
})
  .make({
    init: () => null,
    update: ($) => $.emit(Events.Closed()),
    view: (h) => {
      const identity = selfServiceHtmlIdentity(
        h.props,
        h.reads,
        h.queries.session,
      );
      if (!identity) return View.text("");
      const { key, ...props } = identity;
      return UserSecuritySettingsFields(h, {
        key,
        props,
        onEmit: { Closed: () => HostMessage.Close() },
      });
    },
  })
  .pipe(
    Component.provide([
      GetAuthSession.live,
      ...userSecuritySettingsLayers,
    ]),
  );
