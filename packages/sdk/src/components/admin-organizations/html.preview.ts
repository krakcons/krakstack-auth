import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider/html";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { m } from "@/paraglide/messages";
import { KrakstackAuthProvider, provideAuth } from "../auth-provider/html.js";
import { adminOrganizationsPreview } from "./index.preview.js";
import { AdminOrganizationsTable } from "./html.js";

const Props = Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }).annotate(
  { identifier: "AdminOrganizationsTablePreviewProps" },
);

export const Preview = Html.component({
  name: "AdminOrganizationsTablePreview",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
})
  .make({
    init: () => null,
    update: () => null,
    view: (h) =>
      KrakstackProvider(h, {
        props: { locale: h.props.locale, locales: ["en", "fr"] },
        view: () =>
          KrakstackAuthProvider(h, {
            props: {
              ...adminOrganizationsPreview(h.props.locale),
              enabled: true,
            },
            view: () =>
              h.div.children(
                AdminOrganizationsTable(h, { props: {} }),
                h.p
                  .class("text-muted-foreground mt-3 text-xs")
                  .children(
                    m.component_docs_demo_note({}, { locale: h.props.locale }),
                  ),
              ),
          }),
      }),
  })
  .pipe(provideAuth);

export const mountPreview = (props: typeof Props.Type) =>
  makeHtmlPreviewMount(Preview, props);
