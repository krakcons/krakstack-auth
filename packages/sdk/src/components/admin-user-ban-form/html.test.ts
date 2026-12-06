import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { AdminUserBanForm } from "./html.js";

it.effect(
  "submits unban for the selected user and keeps the confirmation open if denied",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://admin-user-ban-form-test.example.invalid";
      const user = {
        id: "banned-user",
        name: "Demo Doe",
        email: "demo@example.invalid",
        banned: true,
      };
      const requests: Array<{ path: string; method: string; body: unknown }> =
        [];
      registerAuthFixtureTransport(
        baseUrl,
        Object.assign(
          async (...[input, init]: Parameters<typeof globalThis.fetch>) => {
            const request = new Request(input, init);
            requests.push({
              path: new URL(request.url).pathname,
              method: request.method,
              body: await request.json(),
            });
            return Response.json({ message: "Denied" }, { status: 403 });
          },
          { preconnect: () => {} },
        ),
      );

      const play = yield* HtmlPlay.make(AdminUserBanForm, {
        baseUrl,
        action: "unban",
        user,
      });
      expect(requests).toEqual([]);
      yield* play.click(HtmlLocator.role("button", { name: "Unban" }));
      expect(requests).toEqual([
        {
          path: "/api/auth/admin/unban-user",
          method: "POST",
          body: { userId: user.id },
        },
      ]);
      yield* play.expect(HtmlLocator.role("alert")).toExist();
      yield* play
        .expect(HtmlLocator.role("button", { name: "Unban" }))
        .toExist();
      yield* play.expect(HtmlLocator.role("alertdialog")).toBeAbsent();
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
