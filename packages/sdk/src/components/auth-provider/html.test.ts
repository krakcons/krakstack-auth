import { expect, it } from "@effect/vitest";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider/html";
import { Effect, Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import {
  AuthProviderMessage,
  AuthProviderState,
  KrakstackAuthProvider,
} from "./html.js";
import { GetAuthSession, authProviderLayers } from "./index.js";

const Refresh = UiSchema.TaggedEnum({ Pressed: {} });
const Consumer = Html.component({
  name: "AuthProviderTestConsumer",
  model: Schema.Null,
  message: Refresh,
  reads: { auth: AuthProviderState },
}).make({
  init: () => null,
  update: ($) =>
    $.send(AuthProviderState, AuthProviderMessage.RefreshSession()),
  view: (h) => {
    const result = h.reads.auth.session;
    return h.div.children(
      h.p
        .attr("role", "status")
        .children(
          AsyncResult.isSuccess(result) && Redacted.value(result.value) === null
            ? `Signed out (${h.reads.auth.locale})`
            : "Pending",
        ),
      h.button.on("click", Refresh.Pressed()).children("Refresh session"),
    );
  },
});

const Page = Html.component({
  name: "AuthProviderTestPage",
  props: Schema.Struct({
    baseUrl: Schema.String,
    locale: Schema.optional(Schema.Literals(["en", "fr"])),
  }).annotate({ identifier: "AuthProviderTestPageProps" }),
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    KrakstackProvider(h, {
      props: { locale: "fr-CA" },
      view: () =>
        KrakstackAuthProvider(h, {
          props: {
            baseUrl: h.props.baseUrl,
            locale: h.props.locale,
            enabled: true,
            loadConfig: false,
          },
          view: () => Consumer(h, {}),
        }),
    }),
});

it.effect(
  "shares query state with HTML descendants and refetches on request",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://provider-test.example.invalid";
      let reads = 0;
      const sessionLayer = GetAuthSession.toLayer(() =>
        Effect.sync(() => {
          reads += 1;
          return Redacted.make(null);
        }),
      );
      const page = Page.pipe(
        Component.provide([
          sessionLayer,
          authProviderLayers[1],
          authProviderLayers[2],
        ]),
      );
      const play = yield* HtmlPlay.make(page, { baseUrl });
      yield* play
        .expect(HtmlLocator.role("status"))
        .toHaveText("Signed out (fr)");
      expect(reads).toBe(1);
      yield* play.click(
        HtmlLocator.role("button", { name: "Refresh session" }),
      );
      yield* play
        .expect(HtmlLocator.role("status"))
        .toHaveText("Signed out (fr)");
      expect(reads).toBe(2);
      const override = yield* HtmlPlay.make(page, { baseUrl, locale: "en" });
      yield* override
        .expect(HtmlLocator.role("status"))
        .toHaveText("Signed out (en)");
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
