import { expect, it } from "@effect/vitest";
import { Clock, Effect, Redacted, Ref } from "effect";
import { Component } from "effect/ui";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { vi } from "vitest";
import { GetAuthSession, SignOut } from "../auth-provider/index.js";
import {
  previewSession,
  previewSwitchEmail,
} from "../auth-preview-data.fixture.js";
import {
  GetSigninMethods,
  ReloadAfterSwitchAccount,
  RunSignin,
  Signin,
  SigninMessage,
} from "./html.js";

const switchAccountLayers = [
  GetAuthSession.live,
  SignOut.live,
  ReloadAfterSwitchAccount.live,
] as const;

it.effect(
  "prompts for a different account and reloads only after sign-out succeeds",
  () =>
    Effect.gen(function* () {
      let attempts = 0;
      let reloads = 0;
      const page = Signin.pipe(
        Component.provide([
          GetSigninMethods.live,
          RunSignin.live,
          GetAuthSession.toLayer(() =>
            Effect.succeed(Redacted.make(previewSession("en"))),
          ),
          SignOut.toLayer(() =>
            Effect.suspend(() =>
              ++attempts === 1 ? Effect.fail("try again") : Effect.void,
            ),
          ),
          ReloadAfterSwitchAccount.toLayer(() =>
            Effect.sync(() => {
              reloads++;
            }),
          ),
        ]),
      );
      vi.stubGlobal("window", new EventTarget());
      try {
        const play = yield* HtmlPlay.make(page, {
          locale: "en",
          search: `?login_hint=${previewSwitchEmail}`,
          methods: { emailPassword: true, emailOtp: true, google: false },
        });
        const button = HtmlLocator.role("button", { name: "Switch account" });
        yield* play.click(button);
        yield* play
          .expect(HtmlLocator.role("alert"))
          .toHaveText("Couldn’t sign out. Please try again.");
        expect(reloads).toBe(0);
        yield* play.click(button);
        expect(reloads).toBe(1);
      } finally {
        vi.unstubAllGlobals();
      }
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect(
  "chooses a sign-in method before sending or verifying an email code",
  () =>
    Effect.gen(function* () {
      const calls = yield* Ref.make<string[]>([]);
      const page = Signin.pipe(
        Component.provide([
          ...switchAccountLayers,
          GetSigninMethods.toLayer(() =>
            Effect.succeed({
              emailPassword: true,
              emailOtp: true,
              google: false,
            }),
          ),
          RunSignin.toLayer(({ intent, fields }) =>
            Effect.gen(function* () {
              const { email, otp } = Redacted.value(fields);
              yield* Ref.update(calls, (previous) => [
                ...previous,
                `${intent}:${email}:${otp}`,
              ]);
              if (intent === "continue") return SigninMessage.Discovered({});
              if (intent === "sendCode")
                return SigninMessage.CodeSent({
                  sentAt: yield* Clock.currentTimeMillis,
                });
              return SigninMessage.Navigated({
                href: "/",
                authenticated: true,
              });
            }),
          ),
        ]),
      );
      const play = yield* HtmlPlay.make(page, {
        initialEmail: "demo@example.invalid",
        locale: "en",
      });
      const button = (name: string) => HtmlLocator.role("button", { name });
      yield* play.click(button("Continue"));
      expect(yield* Ref.get(calls)).toEqual(["continue:demo@example.invalid:"]);
      yield* play.click(button("Email code"));
      yield* play
        .expect(button("Resend in 60s"))
        .toHaveAttribute("disabled", "");
      const slot = HtmlLocator.role("textbox", { name: "Email code 1 of 6" });
      yield* play.fire(slot, "paste", { text: "012345" });
      yield* play.click(button("Verify code"));
      expect(yield* Ref.get(calls)).toEqual([
        "continue:demo@example.invalid:",
        "sendCode:demo@example.invalid:",
        "verifyCode:demo@example.invalid:012345",
      ]);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect(
  "reads the last-used method and requests password recovery from the password step",
  () =>
    Effect.gen(function* () {
      const requests = yield* Ref.make<string[]>([]);
      const page = Signin.pipe(
        Component.provide([
          ...switchAccountLayers,
          GetSigninMethods.toLayer(() =>
            Effect.succeed({
              emailPassword: true,
              emailOtp: true,
              google: false,
            }),
          ),
          RunSignin.toLayer(({ intent, fields }) =>
            Effect.gen(function* () {
              if (intent === "continue") return SigninMessage.Discovered({});
              if (intent === "resetPassword") {
                const { email } = Redacted.value(fields);
                yield* Ref.update(requests, (previous) => [...previous, email]);
                return SigninMessage.Navigated({
                  href: "/reset-password",
                  authenticated: false,
                });
              }
              return SigninMessage.Failed({});
            }),
          ),
        ]),
      );
      vi.stubGlobal("document", {
        cookie: "krakstack-auth.last_used_login_method=email",
      });
      try {
        const play = yield* HtmlPlay.make(page, {
          initialEmail: "demo@example.invalid",
          locale: "en",
        });
        const button = (name: string) => HtmlLocator.role("button", { name });
        yield* play.click(button("Continue"));
        yield* play.click(button("Password Last used"));
        yield* play.click(button("Forgot password?"));
        expect(yield* Ref.get(requests)).toEqual(["demo@example.invalid"]);
      } finally {
        vi.unstubAllGlobals();
      }
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
