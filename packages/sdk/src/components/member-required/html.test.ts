import { expect, it } from "@effect/vitest";
import { Deferred, Effect, Fiber, Redacted, Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import { Html, HtmlServer } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { previewSession } from "../auth-preview-data.fixture.js";
import { KrakstackAuthProvider } from "../auth-provider/html.js";
import { authProviderLayers, GetAuthSession } from "../auth-provider/index.js";
import { MemberRequired } from "./html.js";

const protectedContent = "Organization dashboard";
const Message = UiSchema.TaggedEnum({ ChangeOrganization: {} });
const Page = Html.component({
  name: "MemberRequiredTestPage",
  props: Schema.Struct({ baseUrl: Schema.String }).annotate({
    identifier: "MemberTestProps",
  }),
  model: Schema.String,
  message: Message,
}).make({
  init: () => "org-a",
  update: () => "org-b",
  view: (h, organizationId) =>
    KrakstackAuthProvider(h, {
      props: {
        baseUrl: h.props.baseUrl,
        enabled: true,
        loadConfig: false,
        locale: "en",
      },
      view: () =>
        h.div.children(
          h.button
            .on("click", Message.ChangeOrganization())
            .children("Change organization"),
          MemberRequired(h, {
            props: { organizationId },
            slots: { content: h.p.children(protectedContent) },
          }),
        ),
    }),
});

const pageWithSession = (signedIn: boolean) =>
  Page.pipe(
    Component.provide([
      ...authProviderLayers.filter((layer) => layer !== GetAuthSession.live),
      GetAuthSession.toLayer(() =>
        Effect.succeed(Redacted.make(signedIn ? previewSession("en") : null)),
      ),
    ]),
  );

const encodeBody = Schema.decodeUnknownSync(
  Schema.Struct({ organizationId: Schema.String }),
);
const date = "2026-01-01T00:00:00.000Z";
const organization = (id: string) => ({
  id,
  name: id,
  slug: id,
  createdAt: date,
});
const found = Locator.text(protectedContent);
const denied = HtmlLocator.role("heading", {
  name: "Organization access required",
});

it.effect(
  "does not consult membership or render protected content when signed out",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://signed-out.member-test.invalid";
      let membershipRequests = 0;
      registerAuthFixtureTransport(
        baseUrl,
        Object.assign(
          async () => {
            membershipRequests++;
            return Response.json(organization("org-a"));
          },
          { preconnect: () => {} },
        ),
      );
      const { html, failures } = yield* HtmlServer.renderToHtml(
        pageWithSession(false),
        { baseUrl },
      );
      expect(failures).toEqual([]);
      expect(membershipRequests).toBe(0);
      expect(html).not.toContain(protectedContent);
    }),
);

it.effect(
  "drops the previous grant while another organization's check is pending or fails",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://changed-org.member-test.invalid";
      const started = yield* Deferred.make<void>();
      const finish = yield* Deferred.make<void>();
      registerAuthFixtureTransport(
        baseUrl,
        Object.assign(
          async (input: RequestInfo | URL, init?: RequestInit) => {
            const request = new Request(input, init);
            const { organizationId } = encodeBody(await request.json());
            if (organizationId === "org-a")
              return Response.json(organization("org-a"));
            await Effect.runPromise(Deferred.succeed(started, undefined));
            await Effect.runPromise(Deferred.await(finish));
            return Response.json({ message: "Unavailable" }, { status: 500 });
          },
          { preconnect: () => {} },
        ),
      );
      const play = yield* HtmlPlay.make(pageWithSession(true), { baseUrl });
      yield* play.expect(found).toExist();
      const click = yield* play
        .click(HtmlLocator.role("button", { name: "Change organization" }))
        .pipe(Effect.forkChild);
      yield* Deferred.await(started);
      yield* play.expect(found).toBeAbsent();
      yield* Deferred.succeed(finish, undefined);
      yield* Fiber.join(click);
      yield* play.expect(found).toBeAbsent();
      yield* play.expect(denied).toExist();
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect(
  "accepts only a pending invitation for the requested organization and rechecks access",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://invite.member-test.invalid";
      const accepted: Array<string> = [];
      const invite = {
        id: "pending-a",
        organizationId: "org-a",
        organizationName: "Studio",
        status: "pending",
        expiresAt: "2099-01-01T00:00:00.000Z",
        role: "member",
        inviterId: "inviter",
        email: previewSession("en").user.email,
      };
      let succeeds = false;
      let checked = 0;
      registerAuthFixtureTransport(
        baseUrl,
        Object.assign(
          async (input: RequestInfo | URL, init?: RequestInit) => {
            const request = new Request(input, init);
            switch (new URL(request.url).pathname) {
              case "/api/auth/organization/set-active":
                checked++;
                return accepted.length
                  ? Response.json(organization("org-a"))
                  : Response.json({ message: "Forbidden" }, { status: 403 });
              case "/api/auth/organization/list-user-invitations":
                return Response.json([
                  { ...invite, id: "pending-b", organizationId: "org-b" },
                  { ...invite, id: "canceled-a", status: "canceled" },
                  invite,
                ]);
              case "/api/auth/organization/accept-invitation":
                if (!succeeds)
                  return Response.json(
                    { message: "Try again" },
                    { status: 400 },
                  );
                accepted.push(
                  Schema.decodeUnknownSync(
                    Schema.Struct({ invitationId: Schema.String }),
                  )(await request.json()).invitationId,
                );
                return Response.json({
                  invitation: { ...invite, status: "accepted" },
                  member: null,
                });
              case "/api/auth/get-session":
                return Response.json(previewSession("en"));
              default:
                return new Response(null, { status: 404 });
            }
          },
          { preconnect: () => {} },
        ),
      );
      const play = yield* HtmlPlay.make(pageWithSession(true), { baseUrl });
      const accept = HtmlLocator.role("button", { name: "Accept invitation" });
      yield* play.expect(accept).toExist();
      yield* play.expect(found).toBeAbsent();
      yield* play.click(accept);
      yield* play.expect(HtmlLocator.role("alert")).toHaveText("Try again");
      yield* play.expect(found).toBeAbsent();
      succeeds = true;
      yield* play.click(accept);
      expect(accepted).toEqual(["pending-a"]);
      expect(checked).toBe(3);
      yield* play.expect(found).toExist();
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
