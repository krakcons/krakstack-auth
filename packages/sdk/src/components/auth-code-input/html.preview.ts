import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { AuthCodeInput } from "./html.js";
import { authCodeExamples } from "./index.preview.js";

export const Preview = Html.component({
  name: "AuthCodeInputPreview",
  props: Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }).annotate({
    identifier: "AuthCodeInputPreviewProps",
  }),
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    h.div
      .class("grid gap-4")
      .children(
        authCodeExamples(h.props.locale).map(({ key, props }) =>
          AuthCodeInput(h, { key, props }),
        ),
      ),
});
