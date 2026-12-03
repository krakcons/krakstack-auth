import {
  Button,
  FieldLabel,
  FieldRoot,
  inputVariants,
} from "@krak-stack/registry/effectcn/form";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { Building2, KeyRound, Mail } from "@krak-stack/registry/lucide-effect";
import { Field } from "effect/ui/kit";
import { AuthCodeInput } from "../auth-code-input/html.js";
import { BackButton } from "../back-button/html.js";
import {
  AuthProviderState,
  type AuthProviderSharedState,
} from "../auth-provider/index.js";
import { PasswordField } from "../password-field/html.js";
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
  type SigninAction,
} from "./index.js";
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

export const Signin = Html.component({
  ...signinOptions,
  reads: {
    localeConfig: krakstackLocaleRead,
    auth: { owner: AuthProviderState, optional: true },
  },
  queries: {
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
  view: (h, model) => {
    const auth = h.reads.auth;
    const locale =
      h.props.locale ??
      auth?.locale ??
      (h.reads.localeConfig?.locale.startsWith("fr") ? "fr" : "en");
    const copy = resolveSigninCopy(locale);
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
        class: lastUsed ? "border-primary relative" : undefined,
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
                  PasswordField(h, {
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
                    button(control.action),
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
  Component.provide([GetSigninMethods.live, RunSignin.live]),
);
