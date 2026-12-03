import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Effect, Redacted, Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import {
  previewEmail,
  previewSession,
  previewSwitchEmail,
} from "../auth-preview-data.fixture.js";
import { GetAuthSession, SignOut } from "../auth-provider/index.js";
import {
  GetSigninMethods,
  ReloadAfterSwitchAccount,
  RunSignin,
  Signin,
  SigninMessage,
} from "./html.js";

const demoSignin = (locale: "en" | "fr") =>
  Signin.pipe(
    Component.provide([
      GetSigninMethods.toLayer(() =>
        Effect.succeed({ emailPassword: true, emailOtp: true, google: true }),
      ),
      GetAuthSession.toLayer(({ baseUrl }) =>
        Effect.succeed(
          Redacted.make(baseUrl === switchUrl ? previewSession(locale) : null),
        ),
      ),
      SignOut.toLayer(() => Effect.fail("Demo sign-out is disabled")),
      ReloadAfterSwitchAccount.toLayer(() => Effect.void),
      RunSignin.toLayer(({ intent }) =>
        Effect.succeed(
          intent === "continue"
            ? SigninMessage.Discovered({})
            : intent === "sendCode" || intent === "resendCode"
              ? SigninMessage.CodeSent({ sentAt: Date.now() })
              : SigninMessage.Failed({}),
        ),
      ),
    ]),
  );
const switchUrl = "https://switch.auth-preview.invalid";
const demos = { en: demoSignin("en"), fr: demoSignin("fr") };
export const Preview = Html.component({
  name: "SigninPreview",
  props: Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }),
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    h.div.class("grid gap-6").children(
      demos[h.props.locale](h, {
        key: "guest",
        props: {
          locale: h.props.locale,
          initialEmail: previewEmail,
          sso: true,
        },
      }),
      demos[h.props.locale](h, {
        key: "switch",
        props: {
          baseUrl: switchUrl,
          locale: h.props.locale,
          initialEmail: previewSwitchEmail,
          search: `?login_hint=${previewSwitchEmail}`,
          sso: true,
        },
      }),
    ),
});
export const mountPreview = (props: { locale: "en" | "fr" }) =>
  makeHtmlPreviewMount(Preview, props);
