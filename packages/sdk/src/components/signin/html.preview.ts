import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Effect, Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { previewEmail } from "../auth-preview-data.fixture.js";
import { GetSigninMethods, RunSignin, Signin, SigninMessage } from "./html.js";

const DemoSignin = Signin.pipe(
  Component.provide([
    GetSigninMethods.toLayer(() =>
      Effect.succeed({ emailPassword: true, emailOtp: true, google: true }),
    ),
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
    DemoSignin(h, {
      props: { locale: h.props.locale, initialEmail: previewEmail, sso: true },
    }),
});
export const mountPreview = (props: { locale: "en" | "fr" }) =>
  makeHtmlPreviewMount(Preview, props);
