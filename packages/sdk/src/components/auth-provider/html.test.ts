import { expect, it } from "@effect/vitest";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider/html";
import { Deferred, Effect, Fiber, Layer, Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, Query, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import {
  previewProjectConfig,
  previewSession,
} from "../auth-preview-data.fixture.js";
import {
  GetActiveAuthOrganization,
  GetAuthInvitations,
  GetAuthOrganizations,
  AuthProviderMessage,
  AuthProviderState,
  KrakstackAuthProvider,
  KrakstackAuthRequired,
} from "./html.js";
import {
  GetAuthProjectConfig,
  GetAuthSession,
  RefreshSession,
  RefreshSessionAndWait,
  authProviderBehaviours,
  authProviderLayers,
  authProviderOptions,
} from "./index.js";

it.effect("treats an unauthorized session response as signed out", () =>
  Effect.gen(function* () {
    const baseUrl = "https://provider-signed-out.example.invalid";
    registerAuthFixtureTransport(
      baseUrl,
      Object.assign(
        async () => Response.json({ message: "Unauthorized" }, { status: 401 }),
        { preconnect: () => {} },
      ),
    );
    const session = yield* GetAuthSession.get({ baseUrl }).pipe(
      Effect.provide([GetAuthSession.live, Query.layer()]),
    );
    expect(Redacted.value(session)).toBeNull();
  }),
);

const Refresh = UiSchema.TaggedEnum({ Pressed: {} });

const RequiredPage = Html.component({
  name: "AuthRequiredTestPage",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  view: (h) =>
    KrakstackAuthProvider(h, {
      props: { enabled: true, projectId: "demo" },
      view: () =>
        KrakstackAuthRequired(h, {
          props: {},
          slots: {
            content: h.p.attr("role", "status").children("Route content"),
            fallback: h.p.attr("role", "status").children("Loading project"),
          },
        }),
    }),
});

it.effect("waits for project config without requiring sign-in", () =>
  Effect.gen(function* () {
    const config = previewProjectConfig("Demo");
    const pendingConfig = yield* Deferred.make<typeof config>();
    const page = RequiredPage.pipe(
      Component.provide([
        ...authProviderLayers.filter(
          (layer) =>
            layer !== GetAuthSession.live &&
            layer !== GetAuthProjectConfig.live,
        ),
        GetAuthSession.toLayer(() => Effect.succeed(Redacted.make(null))),
        GetAuthProjectConfig.toLayer(() => Deferred.await(pendingConfig)),
      ]),
    );
    const play = yield* HtmlPlay.make(page, {});
    yield* play
      .expect(HtmlLocator.role("status"))
      .toHaveText("Loading project");
    yield* Deferred.succeed(pendingConfig, config);
    yield* play.expect(HtmlLocator.role("status")).toHaveText("Route content");
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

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
            loadOrganizations: true,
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
      let organizationReads = 0;
      const sessionLayer = GetAuthSession.toLayer(() =>
        Effect.sync(() => {
          reads += 1;
          return Redacted.make(null);
        }),
      );
      const page = Page.pipe(
        Component.provide([
          sessionLayer,
          GetAuthProjectConfig.live,
          GetActiveAuthOrganization.live,
          GetAuthInvitations.live,
          GetAuthOrganizations.toLayer(() =>
            Effect.sync(() => {
              organizationReads += 1;
              return [];
            }),
          ),
          RefreshSession.live,
          RefreshSessionAndWait.layer.pipe(Layer.provide(sessionLayer)),
        ]),
      );
      const play = yield* HtmlPlay.make(page, { baseUrl });
      yield* play
        .expect(HtmlLocator.role("status"))
        .toHaveText("Signed out (fr)");
      expect(reads).toBe(1);
      expect(organizationReads).toBe(1);
      yield* play.click(
        HtmlLocator.role("button", { name: "Refresh session" }),
      );
      yield* play
        .expect(HtmlLocator.role("status"))
        .toHaveText("Signed out (fr)");
      expect(reads).toBe(2);
      expect(organizationReads).toBe(2);
      const override = yield* HtmlPlay.make(page, { baseUrl, locale: "en" });
      yield* override
        .expect(HtmlLocator.role("status"))
        .toHaveText("Signed out (en)");
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

const AwaitableProvider = Html.component(authProviderOptions).make({
  ...authProviderBehaviours,
  view: (h, model) =>
    h.div.children(
      h.p
        .attr("role", "status")
        .children(
          model.refreshedSession === 1 && AsyncResult.isSuccess(model.session)
            ? Redacted.value(model.session.value)?.user.email
            : "Not refreshed",
        ),
      h.button
        .on(
          "click",
          AuthProviderMessage.RefreshSessionAndWait({ requestId: 1 }),
        )
        .children("Refresh and wait"),
    ),
});

it.effect(
  "publishes the refreshed session and request acknowledgement together",
  () =>
    Effect.gen(function* () {
      const fetchStarted = yield* Deferred.make<void>();
      const fetchCompleted = yield* Deferred.make<void>();
      let reads = 0;
      const sessionLayer = GetAuthSession.toLayer(() =>
        Effect.gen(function* () {
          if (++reads === 1) return Redacted.make(null);
          yield* Deferred.succeed(fetchStarted, undefined);
          yield* Deferred.await(fetchCompleted);
          return Redacted.make(previewSession("en"));
        }),
      );
      const page = AwaitableProvider.pipe(
        Component.provide([
          ...authProviderLayers.filter(
            (layer) =>
              layer !== GetAuthSession.live &&
              layer !== RefreshSessionAndWait.live,
          ),
          sessionLayer,
          RefreshSessionAndWait.layer.pipe(Layer.provide(sessionLayer)),
        ]),
      );
      const play = yield* HtmlPlay.make(page, {
        enabled: true,
        loadConfig: false,
      });
      const status = HtmlLocator.role("status");
      yield* play.expect(status).toHaveText("Not refreshed");
      const click = yield* play
        .click(HtmlLocator.role("button", { name: "Refresh and wait" }))
        .pipe(Effect.forkChild);
      yield* Deferred.await(fetchStarted);
      yield* play.expect(status).toHaveText("Not refreshed");
      yield* Deferred.succeed(fetchCompleted, undefined);
      yield* Fiber.join(click);
      yield* play.expect(status).toHaveText("john.doe@example.invalid");
      expect(reads).toBe(2);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
