import { expect, it } from "@effect/vitest";
import { Effect, Redacted, Ref } from "effect";
import { Component } from "effect/ui";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { RunTwoFactor, TwoFactor, TwoFactorMessage } from "./html.js";

it.effect(
  "submits segmented authenticator codes and plain-text backup codes",
  () =>
    Effect.gen(function* () {
      const requests = yield* Ref.make<
        ReadonlyArray<{ mode: string; code: string; trustDevice: boolean }>
      >([]);
      const page = TwoFactor.pipe(
        Component.provide(
          RunTwoFactor.toLayer(({ mode, fields }) => {
            if (!fields)
              return Effect.succeed(
                TwoFactorMessage.EmailSent({ success: true }),
              );
            return Ref.update(requests, (previous) => [
              ...previous,
              { mode, ...Redacted.value(fields) },
            ]).pipe(
              Effect.as(
                TwoFactorMessage.Verified({ success: false, issue: "badCode" }),
              ),
            );
          }),
        ),
      );
      const play = yield* HtmlPlay.make(page, { locale: "en" });
      const verify = HtmlLocator.role("button", { name: "Submit" });
      const trust = HtmlLocator.role("checkbox", {
        name: "Trust this device for 30 days",
      });
      const authenticatorDigit = HtmlLocator.role("textbox", {
        name: "Authentication code 1 of 6",
      });
      yield* play.click(verify);
      yield* play
        .expect(authenticatorDigit)
        .toHaveAttribute("aria-invalid", "true");
      for (const [index, digit] of "012345".split("").entries()) {
        yield* play.type(
          HtmlLocator.role("textbox", {
            name: `Authentication code ${index + 1} of 6`,
          }),
          digit,
        );
      }
      yield* play.click(verify);
      yield* play.click(
        HtmlLocator.role("button", { name: "Use a backup code" }),
      );
      const backupField = HtmlLocator.role("textbox", { name: "Backup code" });
      yield* play.expect(backupField).toHaveAttribute("name", "code");
      yield* play.expect(backupField).toHaveAttribute("inputmode", "text");
      yield* play.click(trust);
      yield* play.expect(trust).toHaveAttribute("aria-checked", "false");
      // HtmlPlay cannot type in an unmanaged text input. Submit the values a
      // browser would collect from the backup field and the unchecked box.
      yield* play.fire(backupField, "submit", {
        fields: { code: " abcd-efgh " },
      });
      yield* play.expect(backupField).toHaveAttribute("aria-invalid", "true");
      yield* play.click(
        HtmlLocator.role("button", { name: "Send email code" }),
      );
      yield* play
        .expect(HtmlLocator.role("status"))
        .toHaveText("A verification code was sent to your email.");
      yield* play
        .expect(
          HtmlLocator.role("textbox", {
            name: "Email verification code 1 of 6",
          }),
        )
        .toHaveAttribute("inputmode", "numeric");

      expect(yield* Ref.get(requests)).toEqual([
        { mode: "totp", code: "012345", trustDevice: true },
        { mode: "backup", code: "abcd-efgh", trustDevice: false },
      ]);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
