import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { MemberRolesForm, MemberRolesFormEvent } from "./html.js";
import { memberRolesFormPreview, MemberRolesFormPreviewProps } from "./index.preview.js";

const options = {
  name: "MemberRolesFormPreview",
  props: MemberRolesFormPreviewProps,
  model: Schema.Boolean,
  message: MemberRolesFormEvent,
  restore: false,
} as const;

export const Preview = Html.component(options).make({
  init: () => false,
  update: (_, event) => event._tag === "Submit",
  view: (h, submitted) => {
    const { props, saved } = memberRolesFormPreview(h.props.locale);
    return h.div.children(
      MemberRolesForm(h, { props, onEmit: (event) => event }),
      submitted && h.p.attr("role", "status").children(saved),
    );
  },
});
