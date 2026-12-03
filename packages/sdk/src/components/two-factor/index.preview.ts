import { Effect, Schema } from "effect";
import { registerAuthFixtureTransport } from "../auth-client-api.js";

export const twoFactorPreviewProps = Schema.Struct({
  locale: Schema.Literals(["en", "fr"]),
}).annotate({ identifier: "TwoFactorPreviewProps" });

export const twoFactorPreviewPath = "/2fa";
export const twoFactorPreviewBaseUrl =
  "https://two-factor.auth-preview.invalid";

// Sending succeeds; any submitted code is rejected without contacting an auth server.
registerAuthFixtureTransport(
  twoFactorPreviewBaseUrl,
  Object.assign(
    async (...[input, init]: Parameters<typeof globalThis.fetch>) => {
      const request = new Request(input, init);
      const { origin, pathname } = new URL(request.url);
      if (origin !== twoFactorPreviewBaseUrl || request.method !== "POST")
        return new Response(null, { status: 403 });
      await Effect.runPromise(Effect.sleep("250 millis"));
      return pathname === "/api/auth/two-factor/send-otp"
        ? Response.json({ status: true })
        : Response.json({ message: "Invalid code" }, { status: 400 });
    },
    { preconnect: () => {} },
  ),
);
