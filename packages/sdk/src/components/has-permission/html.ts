import { Schema } from "effect";
import { View } from "effect/ui";
import { Html } from "effect/ui/html";
import { hasPermission } from "@krak-stack/registry/access";
import { HasPermissionPropsSchema, PermissionList } from "./schema.js";

const props = Schema.Struct({
  ...HasPermissionPropsSchema.fields,
  permissions: PermissionList,
}).annotate({ identifier: "HasPermissionHtmlProps" });

export const HasPermission = Html.component({
  name: "HasPermission",
  props,
  model: Schema.Null,
  message: Schema.Never,
  slots: ["content"],
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    hasPermission(h.props.permissions, h.props.permission)
      ? h.slots.content
      : View.text(""),
});
