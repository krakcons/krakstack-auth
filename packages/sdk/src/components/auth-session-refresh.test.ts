import { expect, it } from "@effect/vitest";
import { mockFetch } from "../../test/fetch.js";
import { Effect, Exit, Fiber, Redacted } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Query } from "effect/ui";
import { vi } from "vitest";

import { GetAuthSession, refreshAuthSession } from "./auth-provider/index.js";

it.effect("waits for the signed-in session before continuing navigation", () =>
  Effect.gen(function* () {
    const started = Promise.withResolvers<void>();
    const response = Promise.withResolvers<Response>();
    let signedIn = false;
    let navigated = false;
    const now = new Date().toISOString();
    const sessionResponse = {
      session: {
        id: "session",
        userId: "user",
        token: "token",
        expiresAt: now,
        createdAt: now,
        updatedAt: now,
      },
      user: {
        id: "user",
        name: "Login",
        email: "login@example.test",
        emailVerified: true,
        image: null,
        role: null,
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
    };
    const capture: typeof fetch = mockFetch(async () => {
      if (!signedIn) return Response.json(null);
      started.resolve();
      return (await response.promise).clone();
    });
    vi.stubGlobal("fetch", capture);
    try {
      const baseUrl = "https://login-refresh.example.test";
      const args = { baseUrl };
      expect(Redacted.value(yield* GetAuthSession.get(args))).toBeNull();
      signedIn = true;
      const completion = yield* refreshAuthSession(baseUrl).pipe(
        Effect.tap(() =>
          Effect.sync(() => {
            navigated = true;
          }),
        ),
        Effect.forkChild,
      );
      yield* Effect.promise(() => started.promise);
      expect(navigated).toBe(false);
      const pending = yield* GetAuthSession.peek(args);
      expect(pending.waiting).toBe(true);
      expect(
        AsyncResult.getOrElse(
          AsyncResult.map(pending, Redacted.value),
          () => undefined,
        ),
      ).toBeNull();
      response.resolve(Response.json(sessionResponse));
      yield* Fiber.join(completion);
      expect(navigated).toBe(true);
      expect(Redacted.value(yield* GetAuthSession.get(args))?.user.id).toBe(
        "user",
      );
    } finally {
      vi.unstubAllGlobals();
    }
  }).pipe(Effect.provide([Query.layer(), GetAuthSession.live])),
);

it.effect(
  "treats an unauthorized response as signed out, but not an outage",
  () =>
    Effect.gen(function* () {
      const body = { message: "Session unavailable" };
      const capture = vi.fn(
        mockFetch(async () => Response.json(body, { status: 401 })),
      );
      vi.stubGlobal("fetch", capture);
      try {
        const baseUrl = "https://session-status.example.test";
        expect(yield* refreshAuthSession(baseUrl)).toBeNull();
        capture.mockImplementation(
          mockFetch(async () => Response.json(body, { status: 500 })),
        );
        expect(
          Exit.isFailure(yield* Effect.exit(refreshAuthSession(baseUrl))),
        ).toBe(true);
      } finally {
        vi.unstubAllGlobals();
      }
    }).pipe(Effect.provide([Query.layer(), GetAuthSession.live])),
);
