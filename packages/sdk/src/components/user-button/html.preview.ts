import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider/html";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { m } from "@/paraglide/messages";
import { registerAuthPreview } from "../auth-preview.fixture.js";
import { KrakstackAuthProvider, provideAuth } from "../auth-provider/html.js";
import { UserButtonLive } from "./html.js";
import { userButtonPreviewProps } from "./index.preview.js";

const Props = Schema.Struct({
  locale: Schema.Literals(["en", "fr"]),
  baseUrl: Schema.String,
}).annotate({ identifier: "UserButtonPreviewProps" });

export const Preview = Html.component({
  name: "UserButtonPreview",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
})
  .make({
    init: () => null,
    update: () => null,
    view: (h) => {
      const { baseUrl, locale } = h.props;
      return h.div.children(
        KrakstackProvider(h, {
          props: { locale, locales: ["en", "fr"] },
          view: () =>
            KrakstackAuthProvider(h, {
              props: { baseUrl, locale, projectId: "demo", enabled: true },
              view: () =>
                UserButtonLive(h, { props: userButtonPreviewProps(locale) }),
            }),
        }),
        h.p
          .class("text-muted-foreground mt-3 text-xs")
          .children(m.component_docs_demo_note({}, { locale })),
      );
    },
  })
  .pipe(provideAuth);

export const mountPreview = ({ locale }: { locale: "en" | "fr" }) =>
  makeHtmlPreviewMount(Preview, {
    locale,
    baseUrl: registerAuthPreview(locale, true),
  });
