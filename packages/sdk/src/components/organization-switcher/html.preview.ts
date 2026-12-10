import { makeHtmlPreviewMount } from "../html-preview.fixture.js";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider/html";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { m } from "@/paraglide/messages";
import { registerAuthPreview } from "../auth-preview.fixture.js";
import { KrakstackAuthProvider, provideAuth } from "../auth-provider/html.js";
import { OrganizationSwitcher } from "./html.js";
import { organizationSwitcherPreviewProps } from "./index.preview.js";

const Props = Schema.Struct({
  locale: Schema.Literals(["en", "fr"]),
  baseUrl: Schema.String,
}).annotate({
  identifier: "OrganizationSwitcherPreviewProps",
});

export const Preview = Html.component({
  name: "OrganizationSwitcherPreview",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
})
  .make({
    init: () => null,
    update: () => null,
    view: (h) =>
      h.div.children(
        KrakstackProvider(h, {
          props: { locale: h.props.locale, locales: ["en", "fr"] },
          view: () =>
            KrakstackAuthProvider(h, {
              props: {
                baseUrl: h.props.baseUrl,
                enabled: true,
                loadConfig: false,
                loadOrganizations: true,
                loadActiveOrganization: true,
                loadInvitations: true,
              },
              view: () =>
                OrganizationSwitcher(h, {
                  props: organizationSwitcherPreviewProps,
                }),
            }),
        }),
        h.p
          .class("text-muted-foreground mt-3 text-xs")
          .children(m.component_docs_demo_note({}, { locale: h.props.locale })),
      ),
  })
  .pipe(provideAuth);
export const mountPreview = ({ locale }: Pick<typeof Props.Type, "locale">) =>
  makeHtmlPreviewMount(Preview, {
    locale,
    baseUrl: registerAuthPreview(locale, true, false, false, {
      organizationSwitcher: true,
    }),
  });
