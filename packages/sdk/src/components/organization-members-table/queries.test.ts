import { expect, it } from "@effect/vitest";
import { Deferred, Effect } from "effect";
import { AsyncResult } from "effect/reactivity";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { AUTH_CLIENT_CHANGE_EVENT } from "../auth-provider/events.js";
import { watchOrganizationMembers } from "./queries.js";

it.effect("refreshes the mounted member and invitation queries after an auth change", () =>
  Effect.gen(function* () {
    const baseUrl = "https://organization-member-query.example.invalid";
    const events = new EventTarget();
    const members = yield* Deferred.make<number>();
    const invitations = yield* Deferred.make<number>();
    const refreshedMembers = yield* Deferred.make<number>();
    const refreshedInvitations = yield* Deferred.make<number>();
    let memberReads = 0;
    let invitationReads = 0;
    registerAuthFixtureTransport(baseUrl, Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const path = new URL(new Request(input, init).url).pathname;
        if (path.endsWith("/list-members")) {
          memberReads++;
          return Response.json({ members: [], total: memberReads });
        }
        if (path.endsWith("/list-invitations")) {
          invitationReads++;
          return Response.json(Array.from({ length: invitationReads }, (_, index) => ({
            id: `invite-${index}`,
            email: "member@example.invalid",
            role: "member",
            inviterId: "test-user",
            organizationId: "test-organization",
            status: "pending",
            expiresAt: "2040-01-01T00:00:00.000Z",
          })));
        }
        return new Response(null, { status: 404 });
      },
      { preconnect: () => {} },
    ));
    yield* watchOrganizationMembers({ baseUrl, organizationId: "test-organization" }, events, {
      members: (result) => {
        if (!AsyncResult.isSuccess(result) || result.waiting) return;
        const count = result.value.total;
        Effect.runSync(Deferred.succeed(count === 1 ? members : refreshedMembers, count));
      },
      invitations: (result) => {
        if (!AsyncResult.isSuccess(result) || result.waiting) return;
        const count = result.value.length;
        Effect.runSync(Deferred.succeed(count === 1 ? invitations : refreshedInvitations, count));
      },
    }).pipe(Effect.forkScoped);

    expect(yield* Deferred.await(members)).toBe(1);
    expect(yield* Deferred.await(invitations)).toBe(1);
    events.dispatchEvent(new Event(AUTH_CLIENT_CHANGE_EVENT));
    expect(yield* Deferred.await(refreshedMembers)).toBe(2);
    expect(yield* Deferred.await(refreshedInvitations)).toBe(2);
  }).pipe(Effect.scoped),
);
