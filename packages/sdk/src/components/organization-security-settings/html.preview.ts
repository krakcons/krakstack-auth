import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { KrakstackAuthProvider, provideAuth } from "../auth-provider/html.js";
import {
  registerAuthPreview,
  type AuthPreviewProps,
} from "../auth-preview.fixture.js";
import { OrganizationSecuritySettings } from "./html.js";

const Props = Schema.Struct({
  baseUrl: Schema.String,
  locale: Schema.Literals(["en", "fr"]),
}).annotate({ identifier: "OrganizationSecuritySettingsPreviewProps" });

export const Preview = Html.component({
  name: "OrganizationSecuritySettingsPreview",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
})
  .make({
    init: () => null,
    update: () => null,
    view: (h) =>
      KrakstackAuthProvider(h, {
        props: { ...h.props, enabled: true, loadConfig: false },
        view: () => OrganizationSecuritySettings(h, { props: {} }),
      }),
  })
  .pipe(provideAuth);

export const mountPreview = ({ locale }: AuthPreviewProps) =>
  makeHtmlPreviewMount(Preview, {
    locale,
    baseUrl: registerAuthPreview(locale, true),
  });
