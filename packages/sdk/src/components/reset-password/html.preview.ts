import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { ResetPassword } from "./html.js";
import {
  passwordResetExamples,
  passwordResetPreviewLayer,
  passwordResetPreviewLayout,
} from "./index.preview.js";

const DemoResetPassword = ResetPassword.pipe(Component.provide(passwordResetPreviewLayer));
export const Preview = Html.component({
  name: "ResetPasswordPreview",
  props: Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }).annotate({
    identifier: "ResetPasswordPreviewProps",
  }),
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    h.div
      .class(passwordResetPreviewLayout)
      .children(
        passwordResetExamples(h.props.locale).map(({ key, props }) =>
          DemoResetPassword(h, { props, key }),
        ),
      ),
});
export const mountPreview = (props: { locale: "en" | "fr" }) =>
  makeHtmlPreviewMount(Preview, props);
