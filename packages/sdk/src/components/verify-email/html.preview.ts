import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Effect, Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { previewEmail } from "../auth-preview-data.fixture.js";
import {
  RunEmailVerification,
  VerifyEmail,
  VerifyEmailMessage,
} from "./html.js";

const DemoVerifyEmail = VerifyEmail.pipe(
  Component.provide(
    RunEmailVerification.toLayer(({ action }) =>
      Effect.succeed(
        VerifyEmailMessage.Completed({ action, success: action === "resend" }),
      ),
    ),
  ),
);

export const Preview = Html.component({
  name: "VerifyEmailPreview",
  props: Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }).annotate({
    identifier: "VerifyEmailPreviewProps",
  }),
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    DemoVerifyEmail(h, {
      props: {
        locale: h.props.locale,
        initialEmail: previewEmail,
        signInHref: "#",
      },
    }),
});

export const mountPreview = (props: { locale: "en" | "fr" }) =>
  makeHtmlPreviewMount(Preview, props);
