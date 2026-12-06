import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { vi } from "vitest";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { AUTH_CLIENT_CHANGE_EVENT } from "../auth-provider/events.js";
import { OrganizationInvitationsTable } from "./html.js";

it.effect(
  "refreshes the active organization's invitation list after an auth change",
  () =>
    Effect.scoped(
      Effect.gen(function* () {
        const baseUrl = "https://sent-invitation-query.example.invalid";
        const events = new EventTarget();
        yield* Effect.acquireRelease(
          Effect.sync(() => vi.stubGlobal("window", events)),
          () => Effect.sync(() => vi.unstubAllGlobals()),
        );
        const email = "member@example.invalid";
        const requests: string[] = [];
        registerAuthFixtureTransport(
          baseUrl,
          Object.assign(
            async (input: RequestInfo | URL, init?: RequestInit) => {
              const url = new URL(new Request(input, init).url);
              requests.push(`${url.pathname}${url.search}`);
              return Response.json(
                requests.length > 1
                  ? []
                  : [
                      {
                        id: "invite",
                        email,
                        role: "member",
                        inviterId: "test-user",
                        organizationId: "test-organization",
                        status: "pending",
                        expiresAt: "2040-01-01T00:00:00.000Z",
                      },
                    ],
              );
            },
            { preconnect: () => {} },
          ),
        );
        const play = yield* HtmlPlay.make(OrganizationInvitationsTable, {
          baseUrl,
          organizationId: "test-organization",
        });
        yield* play.expect(Locator.text(email)).toExist();
        events.dispatchEvent(new Event(AUTH_CLIENT_CHANGE_EVENT));
        yield* play.expect(Locator.text(email)).toBeAbsent();
        expect(requests).toEqual([
          "/api/auth/organization/list-invitations?organizationId=test-organization",
          "/api/auth/organization/list-invitations?organizationId=test-organization",
        ]);
      }),
    ).pipe(Effect.provide(TestHost.layer())),
);
