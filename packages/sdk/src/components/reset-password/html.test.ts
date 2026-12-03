import { expect, it } from "@effect/vitest";
import { Clock, Effect, Redacted, Ref } from "effect";
import { TestClock } from "effect/testing";
import { Component } from "effect/ui";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { mockFetch } from "../../../test/fetch.js";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import {
  PasswordResetPageMessage,
  ResetPassword,
  ResetPasswordLive,
  RunPasswordReset,
} from "./html.js";

const button = (name: string) => HtmlLocator.role("button", { name });

it.effect("validates the email, confirms a successful send, and gates retries", () =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<string[]>([]);
    const page = ResetPassword.pipe(
      Component.provide(
        RunPasswordReset.toLayer(({ fields }) =>
          Effect.gen(function* () {
            yield* Ref.update(calls, (previous) => [...previous, Redacted.value(fields).email]);
            return PasswordResetPageMessage.Completed({
              reset: false,
              success: true,
              sentAt: yield* Clock.currentTimeMillis,
            });
          }),
        ),
      ),
    );
    yield* TestClock.setTime(1000);
    const play = yield* HtmlPlay.make(page, { redirectTo: "/reset-password" });
    const email = HtmlLocator.role("textbox", { name: "Email" });
    yield* play.click(button("Send reset link"));
    yield* play.expect(email).toHaveAttribute("aria-invalid", "true");
    expect(yield* Ref.get(calls)).toEqual([]);

    yield* play.fire(email, "submit", { fields: { email: "demo@example.invalid" } });
    yield* play.expect(button("Resend in 60s")).toHaveAttribute("disabled", "");
    expect(yield* Ref.get(calls)).toEqual(["demo@example.invalid"]);

    yield* TestClock.adjust("60 seconds");
    yield* play.click(button("Resend email"));
    expect(yield* Ref.get(calls)).toEqual(["demo@example.invalid", "demo@example.invalid"]);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("validates the password and signs out after a successful token reset", () =>
  Effect.gen(function* () {
    const baseUrl = "https://reset-test.example.invalid";
    const requests: Request[] = [];
    registerAuthFixtureTransport(
      baseUrl,
      mockFetch(async (input, init) => {
        const request = new Request(input, init);
        requests.push(request);
        const reset = new URL(request.url).pathname === "/api/auth/reset-password";
        return Response.json(reset ? { status: true } : { success: true });
      }),
    );
    const play = yield* HtmlPlay.make(ResetPasswordLive, {
      baseUrl,
      redirectTo: "/reset-password",
      token: Redacted.make("fixture-token"),
    });
    const password = HtmlLocator.label("New password");
    yield* play.click(button("Submit"));
    yield* play.expect(password).toHaveAttribute("aria-invalid", "true");
    expect(requests).toHaveLength(0);

    yield* play.fire(password, "submit", { fields: { password: "new-password" } });
    yield* play
      .expect(HtmlLocator.role("status"))
      .toHaveText("Your password has been reset. Sign in with your new password.");
    expect(requests.map(({ url }) => new URL(url).pathname)).toEqual([
      "/api/auth/reset-password",
      "/api/auth/sign-out",
    ]);
    expect(yield* Effect.promise(() => requests[0]!.text())).toBe(
      JSON.stringify({ newPassword: "new-password", token: "fixture-token" }),
    );
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
