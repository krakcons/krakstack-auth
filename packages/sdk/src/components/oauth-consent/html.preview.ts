import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Effect, Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { m } from "@/paraglide/messages";
import { OAuthConsent } from "./html.js";
import {
  GetConsentContext,
  readConsentAuthorization,
  OAuthConsentMessage,
  SubmitOAuthConsent,
} from "./index.js";
import { consentPreview } from "./index.preview.js";

const Props = Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }).annotate(
  {
    identifier: "OAuthConsentPreviewProps",
  },
);
const authorization = readConsentAuthorization(consentPreview.search);
const Demo = Html.component({
  name: "OAuthConsentDemo",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    OAuthConsent(h, { props: { authorization, locale: h.props.locale } }),
});

const demoFor = (locale: typeof Props.Type.locale) =>
  Demo.pipe(
    Component.provide([
      GetConsentContext.toLayer((args) =>
        Effect.succeed({
          ...args,
          clientName: m.component_docs_demo_project({}, { locale }),
          email: consentPreview.email,
          activeId: consentPreview.organizationId,
          organizations: [
            {
              id: consentPreview.organizationId,
              slug: consentPreview.organizationId,
              name: m.component_docs_demo_organization({}, { locale }),
            },
          ],
        }),
      ),
      SubmitOAuthConsent.toLayer(({ decision }) =>
        Effect.succeed(OAuthConsentMessage.Completed({ decision })),
      ),
    ]),
  );
const demos = { en: demoFor("en"), fr: demoFor("fr") };

export const Preview = Html.component({
  name: "OAuthConsentPreview",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    h.div.children(
      demos[h.props.locale](h, { props: h.props }),
      h.p
        .class("text-muted-foreground mt-3 text-xs")
        .children(m.component_docs_demo_note({}, { locale: h.props.locale })),
    ),
});

export const mountPreview = (props: typeof Props.Type) =>
  makeHtmlPreviewMount(Preview, props);
