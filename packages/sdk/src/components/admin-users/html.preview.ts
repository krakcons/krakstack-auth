import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { m } from "@/paraglide/messages";
import { AdminUsersTable } from "./html.js";
import { adminUsersPreview } from "./index.preview.js";

const Props = Schema.Struct({ locale: Schema.Literals(["en", "fr"]) });

export const Preview = Html.component({
  name: "AdminUsersTablePreview",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    h.div.children(
      AdminUsersTable(h, { props: adminUsersPreview(h.props.locale) }),
      h.p
        .class("text-muted-foreground mt-3 text-xs")
        .children(m.component_docs_demo_note({}, { locale: h.props.locale })),
    ),
});

export const mountPreview = (props: typeof Props.Type) =>
  makeHtmlPreviewMount(Preview, props);
