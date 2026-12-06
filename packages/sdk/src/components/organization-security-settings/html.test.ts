import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { mockFetch } from "../../../test/fetch.js";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { registerAuthPreview } from "../auth-preview.fixture.js";
import { OrganizationSecuritySettings } from "./html.js";
import { Preview } from "./html.preview.js";

it.effect("loads the authorized active organization without a scope prop", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(Preview, {
      baseUrl: registerAuthPreview("en", true),
      locale: "en",
    });
    yield* play.expect(HtmlLocator.label("OIDC issuer URL")).toExist();
    const name = "Identity provider";
    const expanded = HtmlLocator.role("button", { name, expanded: true });
    const collapsed = HtmlLocator.role("button", { name, expanded: false });
    yield* play.expect(expanded).toExist();
    yield* play.click(expanded);
    yield* play.expect(collapsed).toExist();
    yield* play.click(collapsed);
    yield* play.expect(expanded).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect(
  "scopes standalone SSO updates and rolls back a rejected activation",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://sso-settings-test.example.invalid";
      const organizationId = "org-standalone";
      const connection = {
        organizationId,
        providerId: "fixture-sso",
        issuer: "https://org.example.invalid",
        domain: "example.invalid",
        clientId: "client",
        enabled: false,
        domainVerified: true,
        verificationName: "_sso.example.invalid",
      };
      const mutations: unknown[] = [];
      registerAuthFixtureTransport(
        baseUrl,
        mockFetch(async (input, init) => {
          const request = new Request(input, init);
          if (request.method === "GET") {
            expect(
              new URL(request.url).searchParams.get("organizationId"),
            ).toBe(organizationId);
            return Response.json(connection);
          }
          mutations.push(await request.json());
          return Response.json({ message: "Denied" }, { status: 403 });
        }),
      );
      const play = yield* HtmlPlay.make(OrganizationSecuritySettings, {
        baseUrl,
        organizationId,
      });
      const enable = HtmlLocator.role("button", { name: "Enable SSO" });
      yield* play.click(enable);
      yield* play.expect(HtmlLocator.role("alert")).toExist();
      yield* play.expect(enable).toExist();
      expect(mutations).toEqual([{ organizationId, enabled: true }]);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
