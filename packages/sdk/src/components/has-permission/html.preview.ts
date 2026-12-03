import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { HasPermission } from "./html.js";
import { guardExample } from "./index.preview.js";

export const Preview = Html.component({
  name: "HasPermissionPreview",
  props: Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }).annotate({
    identifier: "HasPermissionPreviewProps",
  }),
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) => {
    const { permissions, messages } = guardExample(h.props.locale);
    return h.div.children(
      HasPermission(h, {
        key: "read",
        props: { permissions, permission: "report:read" },
        slots: { content: h.p.children(messages.read) },
      }),
      HasPermission(h, {
        key: "publish",
        props: { permissions, permission: "report:publish" },
        slots: { content: h.p.children(messages.publish) },
      }),
    );
  },
});
