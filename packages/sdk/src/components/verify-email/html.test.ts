import { expect, it } from "@effect/vitest";
import { Effect, Redacted, Ref } from "effect";
import { Component } from "effect/ui";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import {
  RunEmailVerification,
  VerifyEmail,
  VerifyEmailMessage,
} from "./html.js";

it.effect(
  "validates a missing code, allows resending, and submits the pasted code as one value",
  () =>
    Effect.gen(function* () {
      const requests = yield* Ref.make<
        ReadonlyArray<{ action: string; email: string; otp: string }>
      >([]);
      const page = VerifyEmail.pipe(
        Component.provide(
          RunEmailVerification.toLayer(({ action, fields }) =>
            Ref.update(requests, (previous) => [
              ...previous,
              { action, ...Redacted.value(fields) },
            ]).pipe(
              Effect.as(
                VerifyEmailMessage.Completed({ action, success: true }),
              ),
            ),
          ),
        ),
      );
      const play = yield* HtmlPlay.make(page, {
        initialEmail: "demo@example.invalid",
      });
      const submit = HtmlLocator.role("button", { name: "Submit" });
      const resend = HtmlLocator.role("button", { name: "Resend code" });
      const firstSlot = HtmlLocator.role("textbox", {
        name: "Verification code 1 of 6",
      });
      yield* play.click(submit);
      yield* play.expect(firstSlot).toHaveAttribute("aria-invalid", "true");
      expect(yield* Ref.get(requests)).toEqual([]);

      yield* play.click(resend);
      yield* play
        .expect(HtmlLocator.role("status"))
        .toHaveText("A new verification code has been sent.");

      yield* play.focus(firstSlot);
      yield* play.fire(firstSlot, "paste", { text: "012345" });
      yield* play.click(submit);
      expect(yield* Ref.get(requests)).toEqual([
        { action: "resend", email: "demo@example.invalid", otp: "" },
        { action: "verify", email: "demo@example.invalid", otp: "012345" },
      ]);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
