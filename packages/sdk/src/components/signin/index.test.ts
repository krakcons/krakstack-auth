import { expect, it } from "@effect/vitest";
import { Effect, Option, Redacted, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { Query, Renderer } from "effect/ui";
import { TestHtmlHost } from "effect/ui/html/testing";
import { mockFetch } from "../../../test/fetch.js";
import {
  RunSignin,
  getSigninForm,
  signinBehaviours,
  signinSubmission,
} from "./index.js";

const methods = { emailPassword: true, emailOtp: true, google: false };
const props = { initialEmail: "demo@example.invalid", lastUsed: "email" };
const initial = signinBehaviours.init({ props });

it.effect(
  "only sends OAuth continuation fields for signed Google sign-ins",
  () =>
    Effect.gen(function* () {
      const signed = "client_id=agent&sig=signature";
      const payloads: unknown[] = [];
      const capture = mockFetch(async (input, init) => {
        const request = new Request(input, init);
        expect(new URL(request.url).pathname).toBe("/api/auth/sign-in/social");
        payloads.push(await request.json());
        return Response.json({
          redirect: true,
          url: "https://auth.example.com/api/auth/project-oauth/google",
        });
      });
      const run = yield* RunSignin;
      const args = {
        baseUrl: "https://app.example.com",
        intent: "google",
        fields: Redacted.make({ email: "", password: "", otp: "" }),
        defaultRedirectTo: "/admin",
      } as const;

      for (const oauthQuery of [undefined, Redacted.make(signed)]) {
        const result = yield* run({ ...args, oauthQuery }).pipe(
          Effect.provideService(FetchHttpClient.Fetch, capture),
        );
        expect(result._tag).toBe("Navigated");
      }

      const decode = Schema.decodeUnknownSync(
        Schema.Struct({
          provider: Schema.String,
          oauth_query: Schema.optionalKey(Schema.String),
          additionalData: Schema.optionalKey(
            Schema.Struct({ query: Schema.String }),
          ),
        }),
      );
      expect(payloads.map((payload) => decode(payload))).toEqual([
        { provider: "google" },
        {
          provider: "google",
          oauth_query: signed,
          additionalData: { query: signed },
        },
      ]);
    }).pipe(
      Effect.provide(RunSignin.live),
      Effect.provide(Query.layer()),
      Effect.provide(TestHtmlHost.layer()),
      Effect.provideService(Renderer.Refs, {
        lookup: () => Effect.succeed(Option.none()),
      }),
    ),
);

it("uses the same available actions for display and submission", () => {
  const form = getSigninForm(
    { ...initial, step: "methods" },
    methods,
    props,
    "en",
  );
  expect(form.choices.map(({ intent }) => intent)).toEqual([
    "choosePassword",
    "sendCode",
  ]);
  expect(signinSubmission(form, { intent: "google" }, "en")).toBeUndefined();
  expect(signinSubmission(form, {}, "en")).toBeUndefined();
  expect(signinSubmission(form, { intent: "sendCode" }, "en")?.intent).toBe(
    "sendCode",
  );
});

it("blocks resend during the cooldown but accepts verification as the default action", () => {
  const form = getSigninForm(
    { ...initial, step: "code", resendSeconds: 12 },
    methods,
    props,
    "en",
  );
  expect(
    signinSubmission(form, { intent: "resendCode" }, "en"),
  ).toBeUndefined();
  const message = signinSubmission(form, { otp: "012345" }, "en");
  expect(message?.intent).toBe("verifyCode");
  expect(message && Redacted.value(message.fields).otp).toBe("012345");
});
