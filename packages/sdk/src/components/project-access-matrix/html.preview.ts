import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { ProjectAccessMatrix } from "./html.js";
import { matrixExample } from "./index.preview.js";

export const Preview = Html.component({
  name: "ProjectAccessMatrixPreview",
  props: Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }),
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) => ProjectAccessMatrix(h, { props: matrixExample(h.props.locale) }),
});
