import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { PasswordInput } from "./html.js";
import { passwordExamples, recoveryFeedback } from "./index.preview.js";

const Message = UiSchema.TaggedEnum({
  RequestedRecovery: {},
}).annotate({ identifier: "PasswordInputPreviewMessage" });

export const Preview = Html.component({
  name: "PasswordInputPreview",
  props: Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }).annotate({
    identifier: "PasswordInputPreviewProps",
  }),
  model: Schema.Boolean,
  message: Message,
  restore: false,
}).make({
  init: () => false,
  update: { RequestedRecovery: () => true },
  view: (h, recoveryRequested) =>
    h.div.class("grid max-w-sm gap-4").children(
      passwordExamples(h.props.locale).map(({ key, props }) =>
        PasswordInput(h, {
          key,
          props: { ...props, name: key },
          onEmit: { RecoveryRequested: () => Message.RequestedRecovery() },
        }),
      ),
      h.p
        .attr("role", "status")
        .children(recoveryRequested && recoveryFeedback(h.props.locale)),
    ),
});

export const mountPreview = (props: { locale: "en" | "fr" }) =>
  makeHtmlPreviewMount(Preview, props);
