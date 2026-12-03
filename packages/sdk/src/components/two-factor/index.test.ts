import { expect, it } from "@effect/vitest";
import { Effect, Redacted } from "effect";
import { Component, View } from "effect/ui";
import { Story } from "effect/ui/testing";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import {
  RunTwoFactor,
  twoFactorBehaviours,
  TwoFactorMessage,
  twoFactorOptions,
  twoFactorRequest,
} from "./index.js";

const model = Component.define(twoFactorOptions).make({
  ...twoFactorBehaviours,
  view: () => View.text(""),
});

it.effect(
  "rejects short OTPs, trims backup codes, and suppresses requests while pending",
  () =>
    Effect.gen(function* () {
      const story = yield* Story.make(model, { locale: "fr" });
      const submit = (code: string) =>
        TwoFactorMessage.Submitted({
          fields: Redacted.make({ code, trustDevice: false }),
        });
      story.send(submit("12345"));
      expect(story.model.issue).toBe("invalid");
      story
        .send(TwoFactorMessage.ModeChanged({ mode: "backup" }))
        .send(submit(" ABCD-1234 "))
        .expectExact(
          RunTwoFactor.make({
            mode: "backup",
            locale: "fr",
            fields: Redacted.make({ code: "ABCD-1234", trustDevice: false }),
          }),
        );
      expect(story.model.pending).toBe(true);
      story.keepPending(RunTwoFactor).send(TwoFactorMessage.SendEmail({}));
      story.send(TwoFactorMessage.ModeChanged({ mode: "totp" }));
      expect(story.model.mode).toBe("backup");
      story.resolve(
        RunTwoFactor,
        TwoFactorMessage.Verified({ success: false }),
      );
      expect(story.model).toMatchObject({ pending: false, issue: "verify" });
    }).pipe(Effect.scoped),
);

it.effect(
  "passes the OAuth continuation to backup verification and accepts its redirect result",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://two-factor-test.auth-preview.invalid";
      const payload = {
        code: "ABCD-1234",
        trustDevice: false,
        oauth_query: "client_id=demo&sig=fixture",
      };
      const redirect = {
        url: "https://client.example.invalid/callback?code=demo",
      };
      registerAuthFixtureTransport(
        baseUrl,
        Object.assign(
          async (...[input, init]: Parameters<typeof globalThis.fetch>) => {
            const request = new Request(input, init);
            expect(new URL(request.url).pathname).toBe(
              "/api/auth/two-factor/verify-backup-code",
            );
            expect(request.headers.get("accept-language")).toBe("fr");
            expect(await request.json()).toEqual(payload);
            return Response.json(redirect);
          },
          { preconnect: () => {} },
        ),
      );
      expect(
        yield* twoFactorRequest(baseUrl, () => "fr", "backup", payload),
      ).toEqual(redirect);
    }),
);
