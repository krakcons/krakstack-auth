import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { m } from "@/paraglide/messages";
import { TwoFactorLive } from "./html.js";
import {
  twoFactorPreviewBaseUrl,
  twoFactorPreviewProps,
} from "./index.preview.js";

export const Preview = Html.component({
  name: "TwoFactorPreview",
  props: twoFactorPreviewProps,
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    h.div.children(
      TwoFactorLive(h, {
        props: { baseUrl: twoFactorPreviewBaseUrl, locale: h.props.locale },
      }),
      h.p
        .class("text-muted-foreground mt-3 text-xs")
        .children(m.component_docs_demo_note({}, { locale: h.props.locale })),
    ),
});
export const mountPreview = (props: { locale: "en" | "fr" }) =>
  makeHtmlPreviewMount(Preview, props);
