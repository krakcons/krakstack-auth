import { expect, it } from "@effect/vitest";
import { Effect, Redacted, Ref, Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { OAuthConsent, OAuthConsentLive } from "./html.js";
import {
  GetConsentContext,
  OAuthConsentMessage,
  readConsentAuthorization,
  SubmitOAuthConsent,
} from "./index.js";

it.effect(
  "requires a listed organization for MCP approval but not for denial",
  () =>
    Effect.gen(function* () {
      const calls = yield* Ref.make<
        ReadonlyArray<{
          accept: boolean;
          organizationId?: string | undefined;
          authorization: string;
        }>
      >([]);
      const query =
        "client_id=example&scope=mcp%3Aread+offline_access&sig=demo";
      const page = OAuthConsent.pipe(
        Component.provide([
          GetConsentContext.toLayer((args) =>
            Effect.succeed({
              ...args,
              clientName: "Example",
              organizations: [{ id: "one", name: "Example", slug: "one" }],
            }),
          ),
          SubmitOAuthConsent.toLayer(({ accept, organizationId, decision }) =>
            Ref.update(calls, (items) => [
              ...items,
              {
                accept,
                organizationId,
                authorization: Redacted.value(decision.authorization),
              },
            ]).pipe(Effect.as(OAuthConsentMessage.Completed({ decision }))),
          ),
        ]),
      );
      const play = yield* HtmlPlay.make(page, {
        authorization: readConsentAuthorization(`?${query}&local=value`),
      });
      const approve = HtmlLocator.role("button", { name: "Authorize" });
      const deny = HtmlLocator.role("button", { name: "Deny" });
      const select = HtmlLocator.role("combobox", { name: "Organization" });
      yield* play.expect(approve).toHaveAttribute("disabled", "");
      yield* play.click(deny);
      yield* play.expect(HtmlLocator.role("alert")).toExist();
      yield* play.keydown(select, "ArrowDown");
      const studio = HtmlLocator.role("option", { name: /Example/ });
      yield* play.expect(studio).toExist();
      yield* play.click(studio);
      yield* play.expect(select).toHaveAttribute("aria-expanded", "false");
      yield* play.click(approve);
      expect(yield* Ref.get(calls)).toEqual([
        { accept: false, organizationId: undefined, authorization: query },
        { accept: true, organizationId: "one", authorization: query },
      ]);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect(
  "forwards the signed query and emits the provider callback to the host",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://consent-test.example.invalid";
      const query = "client_id=example&scope=mcp%3Awrite&sig=demo";
      const authorization = readConsentAuthorization(`?${query}&local=value`);
      const callback = "https://client.example.invalid/callback?code=demo";
      const date = "2026-01-01T00:00:00.000Z";
      const requests: Array<{ organization: string | null; body: unknown }> =
        [];
      registerAuthFixtureTransport(
        baseUrl,
        Object.assign(
          async (...[input, init]: Parameters<typeof fetch>) => {
            const request = new Request(input, init);
            const url = new URL(request.url);
            switch (url.pathname) {
              case "/api/auth/get-session":
                return Response.json({
                  user: {
                    id: "user",
                    name: "Demo",
                    email: "demo@example.invalid",
                    emailVerified: true,
                    locale: "en",
                    image: null,
                    role: null,
                    banned: false,
                    createdAt: date,
                    updatedAt: date,
                  },
                  session: {
                    id: "session",
                    token: "not-for-display",
                    userId: "user",
                    activeOrganizationId: "one",
                    expiresAt: date,
                    createdAt: date,
                    updatedAt: date,
                  },
                });
              case "/api/auth/organization/list":
                return Response.json([
                  { id: "one", name: "Studio", slug: "one", createdAt: date },
                ]);
              case "/api/auth/oauth2/public-client":
                return Response.json({
                  client_id: url.searchParams.get("client_id"),
                  client_name: "Example app",
                  redirect_uris: [],
                });
              case "/api/auth/oauth2/consent":
                requests.push({
                  organization: request.headers.get(
                    "x-oauth-consent-organization",
                  ),
                  body: await request.json(),
                });
                return Response.json({ redirect: true, url: callback });
              default:
                return new Response(null, { status: 404 });
            }
          },
          { preconnect: () => {} },
        ),
      );
      const Page = Html.component({
        name: "OAuthConsentTestHost",
        model: Schema.NullOr(Schema.String),
        message: Schema.String,
      }).make({
        init: () => null,
        update: (_, url) => url,
        view: (h, url) =>
          h.div.children(
            OAuthConsentLive(h, {
              props: { authorization, baseUrl },
              onEmit: { Navigate: ({ url }) => Redacted.value(url) },
            }),
            h.output.children(url),
          ),
      });
      const play = yield* HtmlPlay.make(Page, {});
      yield* play
        .expect(
          Locator.and(Locator.tag("p"), Locator.attr("aria-busy", "false")),
        )
        .toHaveText(
          "Example app is requesting access to demo@example.invalid.",
        );
      yield* play.click(HtmlLocator.role("button", { name: "Authorize" }));
      yield* play.expect(HtmlLocator.role("status")).toHaveText(callback);
      expect(requests).toEqual([
        {
          organization: "one",
          body: { accept: true, scope: "mcp:write", oauth_query: query },
        },
      ]);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
