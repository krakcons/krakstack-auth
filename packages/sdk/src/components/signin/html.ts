import { Button } from "@/components/effectcn/button";
import { FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Effect, Option, Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { Building2, KeyRound, Mail } from "@krak-stack/registry/lucide-effect";
import { Field } from "effect/ui/kit";
import { AuthCodeInput } from "../auth-code-input/html.js";
import { getOAuthAuthorizationQuery } from "../../oauth/authorization.js";
import { AuthRedirectURLFromString } from "../../auth/schema.js";
import { BackButton } from "../back-button/html.js";
import {
  AuthProviderState,
  GetAuthSession,
  SignOut,
  type AuthProviderSharedState,
} from "../auth-provider/index.js";
import {
  getAuthReturnDestination,
  readAccountSwitch,
  shouldSwitchAccount,
} from "../login-hint.js";
import { PasswordInput } from "../password-input/html.js";
import { googleLogoPaths } from "../google-logo.js";
import { signinClasses as classes } from "./classes.js";
import {
  GetSigninMethods,
  RunSignin,
  SigninMessage,
  getSigninForm,
  resolveSigninCopy,
  signinBehaviours,
  signinOptions,
  signinSubmission,
  switchAccountBehaviours,
  SwitchAccountMessage,
  switchAccountOptions,
  type SigninAction,
} from "./index.js";
import { switchAccountMessages } from "./messages.js";
import type { SigninPageProps } from "./schema.js";

export type { SigninPageProps } from "./schema.js";
export { GetSigninMethods, RunSignin, SigninMessage };

const matchingProvider = (
  props: SigninPageProps,
  auth: AuthProviderSharedState | undefined,
) =>
  auth &&
  auth.loadConfig !== false &&
  auth.enabled !== false &&
  (!props.baseUrl || props.baseUrl === auth.baseUrl) &&
  (!props.projectId || props.projectId === auth.projectId) &&
  (!props.clientId || props.clientId === auth.clientId)
    ? auth
    : undefined;

const methodIcons = {
  sendCode: Mail,
  choosePassword: KeyRound,
  sso: Building2,
};

export class ReloadAfterSwitchAccount extends Command.Service<ReloadAfterSwitchAccount>()(
  "auth/ReloadAfterSwitchAccount",
  { args: {}, success: Component.Noop },
) {
  static live = this.toLayer(() =>
    Effect.sync(() => globalThis.window?.location.reload()),
  );
}

const SwitchAccount = Html.component(switchAccountOptions).make({
  ...switchAccountBehaviours,
  view: (h, status) => {
    const copy = switchAccountMessages[h.props.locale ?? "en"];
    const [before, after] = copy.switch_account_description.split("{email}");
    const continueTo = h.props.continueHref
      ? new URL(h.props.continueHref, "https://auth-return.invalid")
      : undefined;
    return h.section
      .class(classes.root)
      .attr("aria-labelledby", h.id("title"))
      .children(
        h.header
          .class(classes.header)
          .children(
            h.h2
              .attr("id", h.id("title"))
              .class(classes.title)
              .children(copy.switch_account),
            h.p
              .class(classes.description)
              .children(
                before,
                h.strong.class("font-semibold").children(h.props.email),
                after,
              ),
          ),
        status === "failed" &&
          h.p
            .attr("role", "alert")
            .class(classes.error)
            .children(copy.switch_account_error),
        Button(h, { props: { type: "button", disabled: status === "pending" } })
          .on("click", SwitchAccountMessage.Requested())
          .children(copy.switch_account),
        continueTo &&
          h.form
            .attrs({
              method: "get",
              action: `${continueTo.pathname}${continueTo.hash}`,
            })
            .children(
              Array.from(continueTo.searchParams, ([name, value]) =>
                h.input.attrs({ type: "hidden", name, value }),
              ),
              Button(h, {
                variant: "outline",
                class: "w-full",
                props: { type: "submit" },
              }).children(copy.switch_account_continue),
            ),
      );
  },
});

const matchingSessionProvider = (
  props: SigninPageProps,
  auth: AuthProviderSharedState | undefined,
) =>
  auth &&
  auth.enabled !== false &&
  auth.loadSession !== false &&
  (props.baseUrl === undefined || props.baseUrl === auth.baseUrl)
    ? auth
    : undefined;

const accountSwitch = (props: SigninPageProps) => {
  if (props.oauthQuery || getOAuthAuthorizationQuery(props.search ?? ""))
    return null;
  const search = new URLSearchParams(props.search);
  const target =
    search.get("callbackURL") ??
    search.get("redirect") ??
    search.get("redirectTo") ??
    search.get("returnTo");
  const decode = Schema.decodeUnknownOption(AuthRedirectURLFromString());
  const fallback = props.defaultRedirectTo ?? "/";
  return readAccountSwitch(
    props.search ?? "",
    target && Option.isSome(decode(target)) ? target : fallback,
  );
};

export const Signin = Html.component({
  ...signinOptions,
  reads: {
    localeConfig: krakstackLocaleRead,
    auth: { owner: AuthProviderState, optional: true },
  },
  queries: {
    session: {
      query: GetAuthSession,
      args: ({ props, reads }) =>
        globalThis.window &&
        accountSwitch(props) &&
        !matchingSessionProvider(props, reads.auth)
          ? { baseUrl: props.baseUrl ?? reads.auth?.baseUrl }
          : undefined,
      onChange: () => SigninMessage.MethodsChanged(),
      restore: false,
      dropPrevious: true,
    },
    methods: {
      query: GetSigninMethods,
      args: ({ props, reads }) =>
        props.methods || matchingProvider(props, reads.auth)
          ? undefined
          : {
              baseUrl: props.baseUrl ?? reads.auth?.baseUrl,
              projectId: props.projectId,
              clientId: props.clientId,
            },
      onChange: () => SigninMessage.MethodsChanged(),
    },
  },
}).make({
  ...signinBehaviours,
  init: ({ props }) =>
    signinBehaviours.init({
      props: {
        ...props,
        initialEmail: props.initialEmail ?? accountSwitch(props)?.emailHint,
      },
    }),
  update: ($, message) =>
    message._tag === "AccountSignedOut"
      ? $.run(ReloadAfterSwitchAccount.make({}))
      : signinBehaviours.update($, message),
  view: (h, model) => {
    const auth = h.reads.auth;
    const locale =
      h.props.locale ??
      auth?.locale ??
      (h.reads.localeConfig?.locale.startsWith("fr") ? "fr" : "en");
    const copy = resolveSigninCopy(locale);
    const switching = accountSwitch(h.props);
    const sessionResult =
      matchingSessionProvider(h.props, auth)?.session ?? h.queries.session;
    const session = AsyncResult.getOrElse(
      AsyncResult.map(sessionResult, Redacted.value),
      () => null,
    );
    if (
      switching &&
      session &&
      shouldSwitchAccount(session.user, switching.emailHint)
    ) {
      const href = [
        switching.continueHref,
        getAuthReturnDestination(h.props.defaultRedirectTo ?? "/")
          ?.withoutEmail,
      ].find(
        (href) =>
          href &&
          !href.split(/[?#]/, 1)[0]?.replace(/\/+$/, "").endsWith("/sign-in"),
      );
      return SwitchAccount(h, {
        props: {
          baseUrl: h.props.baseUrl ?? auth?.baseUrl,
          locale,
          email: session.user.email,
          continueHref: href ?? undefined,
        },
        onEmit: { SignedOut: () => SigninMessage.AccountSignedOut() },
      });
    }
    if (
      switching &&
      globalThis.window &&
      AsyncResult.isInitial(sessionResult)
    ) {
      return h.p.attr("role", "status").children(copy.waiting);
    }
    const provider = matchingProvider(h.props, auth);
    const result = provider
      ? AsyncResult.map(provider.config, (config) => config.authOptions)
      : h.queries.methods;
    const methods =
      h.props.methods ?? AsyncResult.getOrElse(result, () => null);
    const form = methods && getSigninForm(model, methods, h.props, locale);
    const button = ({
      intent,
      label,
      variant,
      disabled,
      lastUsed,
    }: SigninAction) =>
      Button(h, {
        variant,
        props: { type: "submit", disabled },
        class: lastUsed ? classes.lastUsedButton : undefined,
      })
        .attrs({ name: "intent", value: intent })
        .children(
          (intent === "sendCode" ||
            intent === "choosePassword" ||
            intent === "sso") &&
            methodIcons[intent](h, { size: 16 }),
          intent === "google" &&
            h.svg
              .attrs({
                viewBox: "0 0 24 24",
                "aria-hidden": "true",
                class: "size-4",
              })
              .children(googleLogoPaths.map((path) => h.path.attrs(path))),
          label,
          lastUsed && " ",
          lastUsed && h.span.class(classes.lastUsed).children(copy.lastUsed),
        );
    const control = form && form.control;
    return h.section
      .class(classes.root)
      .attr("aria-labelledby", h.id("title"))
      .children(
        h.header.class(classes.header).children(
          model.step !== "email" &&
            BackButton(h, {
              label: copy.back,
              disabled: model.pending,
              onPress: SigninMessage.Back(),
            }),
          h.h2
            .attr("id", h.id("title"))
            .class(classes.title)
            .children(copy.title),
          h.p
            .class(classes.description)
            .children(
              model.step === "email"
                ? copy.description
                : [
                    copy.signingInAs,
                    " ",
                    h.strong.class("font-semibold").children(model.email),
                  ],
            ),
        ),
        !form
          ? h.p
              .attr("role", AsyncResult.isFailure(result) ? "alert" : "status")
              .children(
                AsyncResult.isFailure(result) ? copy.config : copy.waiting,
              )
          : h.form
              .class(classes.form)
              .attrs({
                novalidate: "",
                "aria-busy": model.pending ? "true" : "false",
              })
              .on("submit", ({ fields }) =>
                signinSubmission(
                  form,
                  fields,
                  locale,
                  h.props.baseUrl ?? auth?.baseUrl,
                ),
              )
              .children(
                control?.kind === "email" &&
                  Field(h, {
                    key: "email",
                    props: { invalid: control.invalid },
                    view: (field) =>
                      FieldRoot(h, field).children(
                        FieldLabel(h, field).children(control.label),
                        field.control(
                          h.input.class(inputVariants()).attrs({
                            name: "email",
                            type: "email",
                            autocomplete: "email",
                            value: control.value,
                            required: "",
                          }),
                        ),
                      ),
                  }),
                control?.kind === "password" &&
                   PasswordInput(h, {
                    props: {
                      name: "password",
                      label: control.label,
                      autoComplete: "current-password",
                      required: true,
                      recovery: {
                        label: control.action.label,
                        disabled: control.action.disabled,
                      },
                    },
                    onEmit: {
                      RecoveryRequested: () =>
                        signinSubmission(
                          form,
                          { intent: control.action.intent },
                          locale,
                          h.props.baseUrl ?? auth?.baseUrl,
                        ),
                    },
                  }),
                control?.kind === "code" &&
                  h.div.class("flex flex-col gap-2").children(
                    AuthCodeInput(h, {
                      key: String(control.revision),
                      props: { name: "otp", label: control.label },
                    }),
                    h.p.class(classes.description).children(control.hint),
                    Button(h, {
                      variant: control.action.variant,
                      props: { type: "button", disabled: control.action.disabled },
                    })
                      .on("click", () =>
                        signinSubmission(
                          form,
                          { intent: control.action.intent },
                          locale,
                          h.props.baseUrl ?? auth?.baseUrl,
                        ),
                      )
                      .children(control.action.label),
                  ),
                form.error &&
                  h.p
                    .attr("role", "alert")
                    .class(classes.error)
                    .children(form.error),
                form.primary && h.div.children(button(form.primary)),
                form.separator &&
                  h.div.class(classes.divider).children(form.separator),
                form.choices.length > 0 &&
                  h.div
                    .class(classes.methods)
                    .children(form.choices.map(button)),
                form.noMethods &&
                  h.p.class(classes.description).children(copy.noMethods),
              ),
      );
  },
});

export const SigninLive = Signin.pipe(
  Component.provide([
    GetSigninMethods.live,
    GetAuthSession.live,
    RunSignin.live,
    SignOut.live,
    ReloadAfterSwitchAccount.live,
  ]),
);
