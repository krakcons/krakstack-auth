import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { Component } from "effect/ui";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { vi } from "vitest";
import { mockFetch } from "../../../test/fetch.js";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { ApiKeyManagementPanel, managedApiKeyLayers } from "./html.js";
import { subscribeManagedApiKeyChanges } from "./index.js";
import { ApiKeyPanelModel } from "./schema.js";

const button = (name: string) => HtmlLocator.role("button", { name });
const field = (name: string) => HtmlLocator.role("textbox", { name });
const date = "2026-01-01T00:00:00.000Z";
const key = {
  id: "fixture-id",
  name: "Fixture key",
  referenceId: "fixture-org",
  configId: "organization",
  start: "demo_",
  prefix: "demo_",
  refillAmount: null,
  refillInterval: null,
  lastRefillAt: null,
  enabled: true,
  rateLimitEnabled: true,
  rateLimitTimeWindow: 60_000,
  rateLimitMax: 100,
  requestCount: 25,
  remaining: 75,
  lastRequest: null,
  expiresAt: null,
  createdAt: date,
  updatedAt: date,
  permissions: { demo: ["project:read", "project:write"] },
  metadata: { allowedOrigins: ["https://existing.example.invalid"] },
};

it.effect(
  "validates and scopes a personal create, copies only the redacted result, and discards it on Back",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://personal-api-key-test.example.invalid";
      const secret = "fixture-create-response-only";
      const requests: Request[] = [];
      let copied: string | undefined;
      const target = { baseUrl, scope: "user", ownerId: "fixture-user" } as const;
      const refresh = vi.fn();
      const unrelatedRefresh = vi.fn();
      yield* Effect.acquireRelease(
        Effect.sync(() => [
          subscribeManagedApiKeyChanges(target, refresh),
          subscribeManagedApiKeyChanges({ ...target, ownerId: "unrelated" }, unrelatedRefresh),
        ]),
        (subscriptions) => Effect.sync(() => subscriptions.forEach((unsubscribe) => unsubscribe())),
      );
      registerAuthFixtureTransport(
        baseUrl,
        mockFetch(async (input, init) => {
          const request = new Request(input, init);
          requests.push(request);
          return request.method === "GET"
            ? Response.json({ apiKeys: [], total: 0 })
            : Response.json({ id: "created-id", key: secret });
        }),
      );
      yield* Effect.acquireRelease(
        Effect.sync(() =>
          vi.stubGlobal("navigator", {
            clipboard: {
              writeText: async (value: string) => {
                copied = value;
              },
            },
          }),
        ),
        () => Effect.sync(() => vi.unstubAllGlobals()),
      );
      const panel = ApiKeyManagementPanel.pipe(Component.provide(managedApiKeyLayers));
      const play = yield* HtmlPlay.make(panel, {
        baseUrl,
        scope: "user",
        ownerId: "fixture-user",
        permissions: { demo: ["project:read"] },
      });
      const create = button("Create API key");
      const name = field("Key name");
      const origins = field("Allowed referrers (optional)");
      yield* play.click(create);
      yield* play.click(create);
      yield* play.expect(name).toHaveAttribute("aria-invalid", "true");
      yield* play.type(name, " Integration ");
      yield* play.type(origins, "ftp://invalid.example");
      yield* play.click(create);
      yield* play.expect(origins).toHaveAttribute("aria-invalid", "true");
      expect(requests.filter(({ method }) => method !== "GET")).toEqual([]);
      yield* play.type(origins, "https://app.example.invalid/path, https://app.example.invalid");
      yield* play.click(button("Select all"));
      yield* play.click(create);
      yield* play.expect(Locator.text(secret)).toExist();
      expect(refresh).toHaveBeenCalledOnce();
      expect(unrelatedRefresh).not.toHaveBeenCalled();
      const request = requests.find(({ method }) => method === "POST")!;
      expect(new URL(request.url).pathname).toBe("/api/auth/create-api-key");
      expect(yield* Effect.promise(() => request.json())).toEqual({
        configId: "user",
        name: "Integration",
        permissions: { demo: ["project:read"] },
        referrers: ["https://app.example.invalid"],
      });
      expect(new URL(requests[0]!.url).searchParams.get("organizationId")).toBeNull();
      const model = play.root.model()!;
      expect(JSON.stringify(model)).not.toContain(secret);
      expect(Schema.encodeUnknownOption(Schema.toCodecJson(ApiKeyPanelModel))(model)._tag).toBe(
        "None",
      );
      yield* play.click(button("Copy"));
      expect(copied).toBe(secret);
      yield* play.expect(Locator.text("Copied")).toExist();
      yield* play.click(button("Back"));
      yield* play.expect(Locator.text(secret)).toBeAbsent();
      expect(play.root.model()?.secret).toBeUndefined();
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect(
  "scopes organization requests, edits only catalogued grants, reloads, and reports delete failures",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://organization-api-key-test.example.invalid";
      const requests: Request[] = [];
      let current = key;
      let getCount = 0;
      let failDelete = true;
      let deleted = false;
      registerAuthFixtureTransport(
        baseUrl,
        mockFetch(async (input, init) => {
          const request = new Request(input, init);
          requests.push(request.clone());
          if (request.method === "GET") {
            getCount++;
            return Response.json({
              apiKeys: deleted ? [] : [current],
              total: Number(!deleted),
            });
          }
          if (request.method === "PATCH") {
            current = { ...current, ...(await request.json()) };
            return Response.json({ ok: true });
          }
          if (new URL(request.url).pathname.endsWith("/create-api-key")) {
            return Response.json({
              id: "new-fixture-key",
              key: "fixture-org-one-time",
            });
          }
          if (failDelete) return Response.json({ message: "Forbidden" }, { status: 403 });
          deleted = true;
          return Response.json({ success: true });
        }),
      );
      const panel = ApiKeyManagementPanel.pipe(Component.provide([...managedApiKeyLayers]));
      const play = yield* HtmlPlay.make(panel, {
        baseUrl,
        scope: "organization",
        ownerId: "fixture-org",
        permissions: { demo: ["project:read"] },
      });
      expect(Object.fromEntries(new URL(requests[0]!.url).searchParams)).toEqual({
        configId: "organization",
        organizationId: "fixture-org",
      });
      yield* play.click(button("Actions: Fixture key"));
      yield* play.click(HtmlLocator.role("menuitem", { name: "Edit API key" }));
      const name = field("Key name");
      const enabled = HtmlLocator.role("checkbox", { name: "Enabled" });
      yield* play.expect(name).toHaveValue("Fixture key");
      yield* play.expect(enabled).toHaveAttribute("aria-checked", "true");
      yield* play
        .expect(field("Allowed referrers (optional)"))
        .toHaveValue("https://existing.example.invalid");
      yield* play.click(button("Clear all"));
      yield* play.click(enabled);
      yield* play.expect(enabled).toHaveAttribute("aria-checked", "false");
      expect(requests.some(({ method }) => method === "PATCH")).toBe(false);
      yield* play.type(name, "Updated key");
      yield* play.submit(name);
      yield* play.expect(button("Actions: Updated key")).toExist();
      const update = requests.find(({ method }) => method === "PATCH")!;
      expect(new URL(update.url).pathname).toBe("/api/auth/api-key/fixture-id");
      expect(yield* Effect.promise(() => update.json())).toEqual({
        configId: "organization",
        name: "Updated key",
        enabled: false,
        permissions: { demo: [] },
        referrers: ["https://existing.example.invalid"],
      });
      expect(getCount).toBeGreaterThan(1);
      yield* play.click(button("Actions: Updated key"));
      yield* play.click(HtmlLocator.role("menuitem", { name: "Edit API key" }));
      yield* play.expect(enabled).toHaveAttribute("aria-checked", "false");
      yield* play.click(button("Back"));
      yield* play.click(button("Actions: Updated key"));
      yield* play.click(HtmlLocator.role("menuitem", { name: "Delete" }));
      yield* play.expect(HtmlLocator.role("alert")).toHaveText("Could not delete the API key.");
      const remove = requests.find(({ method }) => method === "POST")!;
      expect(yield* Effect.promise(() => remove.json())).toEqual({
        configId: "organization",
        keyId: "fixture-id",
      });
      failDelete = false;
      yield* play.click(button("Actions: Updated key"));
      yield* play.click(HtmlLocator.role("menuitem", { name: "Delete" }));
      yield* play.expect(button("Actions: Updated key")).toBeAbsent();

      yield* play.click(button("Create API key"));
      yield* play.expect(enabled).toBeAbsent();
      yield* play.type(name, "New fixture key");
      yield* play.click(button("Select all"));
      yield* play.submit(name);
      yield* play.expect(Locator.text("fixture-org-one-time")).toExist();
      const create = requests.find(({ url }) => new URL(url).pathname.endsWith("/create-api-key"))!;
      expect(yield* Effect.promise(() => create.json())).toEqual({
        configId: "organization",
        organizationId: "fixture-org",
        name: "New fixture key",
        permissions: { demo: ["project:read"] },
        referrers: [],
      });
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
