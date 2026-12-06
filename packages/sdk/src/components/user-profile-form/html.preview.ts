import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider/html";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { registerAuthPreview } from "../auth-preview.fixture.js";
import { KrakstackAuthProvider, provideAuth } from "../auth-provider/html.js";
import { UserSecuritySettings } from "../user-security-settings/html.js";
import { UserProfileForm } from "./html.js";

const Props = Schema.Struct({
  locale: Schema.Literals(["en", "fr"]),
  example: Schema.Literals(["profile", "security"]),
  baseUrl: Schema.String,
}).annotate({ identifier: "AccountDocsPreviewProps" });
export const Preview = Html.component({
  name: "AccountDocsPreview",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
})
  .make({
    init: () => null,
    update: () => null,
    view: (h) => {
      const { locale, example, baseUrl } = h.props;
      return KrakstackProvider(h, {
        props: { locale, locales: ["en", "fr"] },
        view: () =>
          KrakstackAuthProvider(h, {
            props: { baseUrl, locale, projectId: "demo", enabled: true },
            view: () =>
              example === "profile"
                ? UserProfileForm(h, { props: {} })
                : UserSecuritySettings(h, { props: {} }),
          }),
      });
    },
  })
  .pipe(provideAuth);

export const mountAccountPreview = ({
  locale,
  example,
}: Pick<typeof Props.Type, "locale" | "example">) =>
  makeHtmlPreviewMount(Preview, {
    locale,
    example,
    baseUrl: registerAuthPreview(locale, true),
  });

export const mountPreview = ({ locale }: Pick<typeof Props.Type, "locale">) =>
  mountAccountPreview({ locale, example: "profile" });
