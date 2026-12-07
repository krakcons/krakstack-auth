import { it } from "@effect/vitest";
import { Effect, Redacted, Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { previewSession } from "../auth-preview-data.fixture.js";
import { KrakstackAuthProvider } from "../auth-provider/html.js";
import { authProviderLayers, GetAuthSession } from "../auth-provider/index.js";
import { UserSecuritySettings } from "../user-security-settings/html.js";
import { UserProfileForm } from "./html.js";

const Message = UiSchema.TaggedEnum({ Close: {} });
const Page = Html.component({
  name: "StandaloneSelfServiceTest",
  props: Schema.Struct({ impersonating: Schema.Boolean }),
  model: Schema.Boolean,
  message: Message,
})
  .make({
    init: () => true,
    update: () => false,
    view: (h, open) =>
      KrakstackAuthProvider(h, {
        props: {
          enabled: true,
          locale: "fr",
          loadConfig: false,
          baseUrl: h.props.impersonating ? "https://impersonation.example.invalid" : undefined,
        },
        view: () =>
          h.div.children(
            open &&
              UserProfileForm(h, {
                props: {},
                onEmit: (event) => event._tag === "Submit" ? Message.Close() : undefined,
              }),
            !open && UserSecuritySettings(h, { props: {} }),
            h.props.impersonating && UserSecuritySettings(h, { props: {} }),
          ),
      }),
  })
  .pipe(
    Component.provide([
      ...authProviderLayers.filter((layer) => layer !== GetAuthSession.live),
      GetAuthSession.toLayer(({ baseUrl }) => {
        const data = previewSession("fr");
        return Effect.succeed(
          Redacted.make(
            baseUrl
              ? {
                  ...data,
                  session: { ...data.session, impersonatedByOrganizationId: "org" },
                }
              : data,
          ),
        );
      }),
    ]),
  );

it.effect("the inline profile uses the signed-in identity without mounting a dialog", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(Page, { impersonating: false });
    yield* play.expect(HtmlLocator.label("Nom")).toHaveValue(previewSession("fr").user.name);
    yield* play.expect(HtmlLocator.role("dialog")).toBeAbsent();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("standalone workflows remain unavailable during organization impersonation", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(Page, { impersonating: true });
    yield* play.expect(HtmlLocator.role("dialog")).toBeAbsent();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
