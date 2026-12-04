import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider/html";
import { Effect, Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { m } from "@/paraglide/messages";
import { previewProjectConfig } from "../auth-preview-data.fixture.js";
import {
  AuthProviderState,
  KrakstackAuthProvider,
  KrakstackAuthRequired,
} from "./html.js";
import {
  authProviderLayers,
  GetAuthProjectConfig,
  GetAuthSession,
} from "./index.js";

const Props = Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }).annotate(
  { identifier: "AuthProviderPreviewProps" },
);

const ProviderStatus = Html.component({
  name: "AuthProviderPreviewStatus",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
  reads: { auth: AuthProviderState },
}).make({
  init: () => null,
  update: () => null,
  view: (h) => {
    const config = AsyncResult.getOrElse(h.reads.auth.config, () => null);
    return h.p
      .attr("role", "status")
      .children(
        config?.name ??
          m.component_docs_loading({}, { locale: h.props.locale }),
      );
  },
});

const ProviderDemo = Html.component({
  name: "AuthProviderDemo",
  props: Schema.Struct({
    ...Props.fields,
    requireConfig: Schema.Boolean,
  }).annotate({ identifier: "AuthProviderDemoProps" }),
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    KrakstackProvider(h, {
      props: { locale: h.props.locale, locales: ["en", "fr"] },
      view: () =>
        KrakstackAuthProvider(h, {
          props: { projectId: "demo", enabled: true },
          view: () => {
            const status = ProviderStatus(h, {
              props: { locale: h.props.locale },
            });
            return h.props.requireConfig
              ? KrakstackAuthRequired(h, {
                  props: {},
                  slots: { content: status },
                })
              : status;
          },
        }),
    }),
});

const demoFor = (locale: typeof Props.Type.locale) =>
  ProviderDemo.pipe(
    Component.provide([
      GetAuthSession.toLayer(() => Effect.succeed(Redacted.make(null))),
      GetAuthProjectConfig.toLayer(() =>
        Effect.succeed(
          previewProjectConfig(m.component_docs_demo_project({}, { locale })),
        ),
      ),
      ...authProviderLayers.filter(
        (layer) =>
          layer !== GetAuthSession.live && layer !== GetAuthProjectConfig.live,
      ),
    ]),
  );

const demos = { en: demoFor("en"), fr: demoFor("fr") };

export const Preview = Html.component({
  name: "AuthProviderPreview",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    h.div.children(
      demos[h.props.locale](h, {
        props: { ...h.props, requireConfig: false },
      }),
      h.p
        .class("text-muted-foreground mt-3 text-xs")
        .children(m.component_docs_demo_note({}, { locale: h.props.locale })),
    ),
});

export const mountPreview = (props: typeof Props.Type) =>
  makeHtmlPreviewMount(Preview, props);

export const RequiredPreview = Html.component({
  name: "AuthRequiredPreview",
  props: Props,
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    demos[h.props.locale](h, {
      props: { ...h.props, requireConfig: true },
    }),
});
