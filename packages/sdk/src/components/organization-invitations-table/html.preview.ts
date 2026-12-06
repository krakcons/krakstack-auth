import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider/html";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { KrakstackAuthProvider, provideAuth } from "../auth-provider/html.js";
import { OrganizationInvitationsTable } from "./html.js";
import { registerOrganizationInvitationsPreview } from "./index.preview.js";

const Props = Schema.Struct({
  locale: Schema.Literals(["en", "fr"]),
  baseUrl: Schema.String,
}).annotate({ identifier: "OrganizationInvitationsPreviewProps" });

export const Preview = Html.component({
  name: "OrganizationInvitationsPreview",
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
              baseUrl: h.props.baseUrl,
              enabled: true,
              loadConfig: false,
              loadActiveOrganization: true,
            },
            view: () => OrganizationInvitationsTable(h, { props: {} }),
          }),
      }),
  })
  .pipe(provideAuth);

export const mountPreview = ({ locale }: Pick<typeof Props.Type, "locale">) =>
  makeHtmlPreviewMount(Preview, {
    locale,
    baseUrl: registerOrganizationInvitationsPreview(locale),
  });
