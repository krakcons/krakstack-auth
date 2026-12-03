import { Clock, Effect, Redacted } from "effect";
import { previewEmail } from "../auth-preview-data.fixture.js";
import { PasswordResetPageMessage, RunPasswordReset } from "./index.js";
import type { PasswordResetPageProps } from "./schema.js";

const common = { redirectTo: "/reset-password", signInHref: "#" };

export const passwordResetExamples = (locale: "en" | "fr") =>
  [
    {
      key: "request",
      props: { ...common, locale, initialEmail: previewEmail },
    },
    {
      key: "reset",
      props: { ...common, locale, token: Redacted.make("demo-only") },
    },
  ] satisfies ReadonlyArray<{ key: string; props: PasswordResetPageProps }>;

export const passwordResetPreviewLayout = "flex flex-col gap-4";

export const passwordResetPreviewLayer = RunPasswordReset.toLayer(({ token }) =>
  Effect.sleep("250 millis").pipe(
    Effect.andThen(Clock.currentTimeMillis),
    Effect.map((sentAt) =>
      PasswordResetPageMessage.Completed({
        reset: Boolean(token),
        success: true,
        sentAt,
      }),
    ),
  ),
);
