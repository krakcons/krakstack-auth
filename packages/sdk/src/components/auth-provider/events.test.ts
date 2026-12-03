import { expect, it } from "@effect/vitest";
import { Effect, Fiber } from "effect";
import { vi } from "vitest";
import { mockFetch } from "../../../test/fetch.js";
import {
  AUTH_CLIENT_CHANGE_EVENT,
  AUTH_SESSION_CHANGE_EVENT,
  notifyAuthSessionChange,
  reloadAfterImpersonation,
} from "./events.js";
import { runRefreshAuthSession } from "./view.js";

it.effect("awaits a fresh session response before notifying mounted models", () =>
  Effect.gen(function* () {
    const window = new EventTarget();
    const change = vi.fn();
    window.addEventListener(AUTH_CLIENT_CHANGE_EVENT, change);
    const started = Promise.withResolvers<void>();
    const response = Promise.withResolvers<Response>();
    vi.stubGlobal("window", window);
    vi.stubGlobal(
      "fetch",
      mockFetch(async () => {
        started.resolve();
        return response.promise;
      }),
    );
    try {
      const refresh = yield* runRefreshAuthSession(
        "https://session-refresh.example.test",
      ).pipe(Effect.forkChild);
      yield* Effect.promise(() => started.promise);
      expect(change).not.toHaveBeenCalled();
      response.resolve(Response.json(null));
      expect(yield* Fiber.join(refresh)).toBeNull();
      expect(change).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  }),
);

it("notifies query models without retriggering legacy auth listeners", () => {
  const window = new EventTarget();
  const sessionChange = vi.fn();
  const authChange = vi.fn();
  window.addEventListener(AUTH_SESSION_CHANGE_EVENT, sessionChange);
  window.addEventListener(AUTH_CLIENT_CHANGE_EVENT, authChange);
  vi.stubGlobal("window", window);
  try {
    notifyAuthSessionChange();
    expect(sessionChange).toHaveBeenCalledTimes(1);
    expect(authChange).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("reloads after impersonation without notifying the previous user's guards", () => {
  const reload = vi.fn();
  const window = Object.assign(new EventTarget(), { location: { reload } });
  const change = vi.fn();
  window.addEventListener(AUTH_CLIENT_CHANGE_EVENT, change);
  window.addEventListener(AUTH_SESSION_CHANGE_EVENT, change);
  vi.stubGlobal("window", window);
  try {
    reloadAfterImpersonation();
    expect(reload).toHaveBeenCalledExactlyOnceWith();
    expect(change).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});
