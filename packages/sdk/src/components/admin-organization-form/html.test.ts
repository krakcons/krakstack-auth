import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { mockFetch } from "../../../test/fetch.js";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { AdminOrganizationFormLive } from "./html.js";

it.effect("validates before saving and uploads a chosen logo in the create flow", () =>
  Effect.gen(function* () {
    const baseUrl = "https://organization-form-test.example.invalid";
    const requests: Request[] = [];
    registerAuthFixtureTransport(
      baseUrl,
      mockFetch(async (input, init) => {
        const request = new Request(input, init);
        if (request.method === "GET") {
          return Response.json({
            data: [],
            meta: { page: 0, pageSize: 100, total: 0, pageCount: 0 },
          });
        }
        requests.push(request);
        return request.url.endsWith("/image/upload")
          ? Response.json({ url: "/api/auth/assets/logos/example.png" })
          : Response.json({
              id: "new",
              name: "Example Org",
              slug: "example-org",
              createdAt: "2026-01-01T00:00:00.000Z",
            });
      }),
    );
    const play = yield* HtmlPlay.make(AdminOrganizationFormLive, { baseUrl });
    const name = HtmlLocator.role("textbox", { name: "Name" });
    yield* play.click(HtmlLocator.role("button", { name: "Save" }));
    yield* play.expect(name).toHaveAttribute("aria-invalid", "true");
    expect(requests).toEqual([]);

    yield* play.fire(HtmlLocator.label("Choose file"), "change", {
      files: [new File(["image"], "example.png", { type: "image/png" })],
    });
    yield* play.fire(name, "submit", { fields: { name: " Example Org ", slug: "" } });
    expect(requests.map(({ url }) => new URL(url).pathname)).toEqual([
      "/api/auth/image/upload",
      "/api/auth/admin/organizations",
    ]);
    expect(yield* Effect.promise(() => requests[1]!.json())).toEqual({
      name: "Example Org",
      slug: "example-org",
      logo: "logos/example.png",
    });
    expect(play.root.emitted).toEqual([
      expect.objectContaining({
        _tag: "Saved",
        organization: expect.objectContaining({ id: "new" }),
      }),
    ]);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("clears a parent on edit, shows save failures, and emits close on dismissal", () =>
  Effect.gen(function* () {
    const baseUrl = "https://organization-form-edit-test.example.invalid";
    const organization = {
      id: "child",
      name: "Child",
      slug: "child",
      parentId: "parent",
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    const requests: Request[] = [];
    registerAuthFixtureTransport(
      baseUrl,
      mockFetch(async (input, init) => {
        const request = new Request(input, init);
        if (request.method === "GET") {
          return Response.json({
            data: [{ ...organization, id: "parent", name: "Parent", parentId: null }],
            meta: { page: 0, pageSize: 100, total: 1, pageCount: 1 },
          });
        }
        requests.push(request);
        return new Response(null, { status: 500 });
      }),
    );
    const play = yield* HtmlPlay.make(AdminOrganizationFormLive, {
      baseUrl,
      organization: { ...organization, createdAt: new Date(organization.createdAt) },
    });
    yield* play.click(HtmlLocator.role("combobox", { name: "Parent organization" }));
    yield* play.click(HtmlLocator.role("option", { name: "No parent organization" }));
    yield* play.click(HtmlLocator.role("button", { name: "Save" }));
    expect(requests[0]?.method).toBe("PATCH");
    expect(yield* Effect.promise(() => requests[0]!.json())).toEqual({
      name: "Child",
      slug: "child",
      parentId: null,
    });
    yield* play.expect(HtmlLocator.role("alert")).toHaveText("Unable to update organization.");
    yield* play.click(HtmlLocator.role("button", { name: "Close" }));
    expect(play.root.emitted).toEqual([{ _tag: "Closed" }]);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
