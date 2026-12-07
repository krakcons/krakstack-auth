import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { mockFetch } from "../../../test/fetch.js";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { OrganizationCreateForm } from "./html.js";

it.effect("validates and creates an organization without the switcher", () =>
  Effect.gen(function* () {
    const baseUrl = "https://organization-create-form.example.invalid";
    const requests: Request[] = [];
    registerAuthFixtureTransport(
      baseUrl,
      mockFetch((input, init) => {
        const request = new Request(input, init);
        requests.push(request);
        return Promise.resolve(
          Response.json({
            id: "studio",
            name: "Studio Québec",
            slug: "studio-qu-bec",
            createdAt: "2026-01-01T00:00:00.000Z",
          }),
        );
      }),
    );
    const play = yield* HtmlPlay.make(OrganizationCreateForm, { baseUrl });
    yield* play.expect(HtmlLocator.role("dialog")).toBeAbsent();
    const submit = HtmlLocator.role("button", { name: "Create organization" });
    const name = Locator.attr("name", "enName");
    yield* play.submit(submit);
    yield* play.expect(name).toHaveAttribute("aria-invalid", "true");
    expect(requests).toEqual([]);
    yield* play.type(name, "Studio Québec");
    yield* play.submit(submit);

    expect(requests.map(({ url }) => new URL(url).pathname)).toEqual([
      "/api/auth/organization/create",
    ]);
    expect(yield* Effect.promise(() => requests[0]!.json())).toMatchObject({
      name: "Studio Québec",
      slug: "studio-qu-bec",
      metadata: { translations: [{ locale: "en", name: "Studio Québec" }] },
    });
    expect(play.root.emitted).toEqual([
      { _tag: "PendingChanged", pending: true },
      { _tag: "PendingChanged", pending: false },
      expect.objectContaining({
        _tag: "Submit",
        organization: expect.objectContaining({ id: "studio" }),
      }),
    ]);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
