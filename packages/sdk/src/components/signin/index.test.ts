import { expect, it } from "@effect/vitest";
import { Redacted } from "effect";
import { getSigninForm, signinBehaviours, signinSubmission } from "./index.js";

const methods = { emailPassword: true, emailOtp: true, google: false };
const props = { initialEmail: "demo@example.invalid", lastUsed: "email" };
const initial = signinBehaviours.init({ props });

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
