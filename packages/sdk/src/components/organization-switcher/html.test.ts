import { fileURLToPath } from "node:url";
import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { registerAuthPreview } from "../auth-preview.fixture.js";
import { Preview } from "./html.preview.js";
import { organizationSwitcherScenario } from "./index.preview.js";

it("bundles the HTML entry point without importing React", async () => {
  const result = await Bun.build({
    entrypoints: [fileURLToPath(new URL("./html.ts", import.meta.url))],
    plugins: [
      {
        name: "reject-react",
        setup: (build) => {
          build.onResolve(
            { filter: /^(react|react-dom)(\/|$)/ },
            ({ path, importer }) => {
              throw new Error(`Unexpected React import "${path}" in ${importer}`);
            },
          );
        },
      },
    ],
  });

  expect(result.success).toBe(true);
});

it.effect(
  "opens and closes the invitations dialog through the organization menu",
  () =>
    Effect.gen(function* () {
      const { organization } = organizationSwitcherScenario("en");
      const play = yield* HtmlPlay.make(Preview, {
        locale: "en",
        baseUrl: registerAuthPreview("en", true),
      });
      const trigger = HtmlLocator.role("button", {
        name: `${organization.name} ${organization.slug}`,
      });
      const invitations = HtmlLocator.role("menuitem", {
        name: "Organization invitations",
      });
      const close = HtmlLocator.role("button", { name: "Close" });
      yield* play.click(trigger);
      yield* play.click(invitations);
      yield* play
        .expect(
          HtmlLocator.role("heading", { name: "Organization invitations" }),
        )
        .toHaveText("Organization invitations");
      yield* play.click(close);
      yield* play.expect(close).toHaveCount(0);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

const fixture = (name: string, owner = true) => {
  const { organization, session } = organizationSwitcherScenario("en");
  const baseUrl = `https://${name}.example.invalid`;
  const calls: Array<{ path: string; body: unknown }> = [];
  let removed = false;
  const sentInvitations: Array<{
    id: string;
    email: string;
    role: string;
    organizationId: string;
    inviterId: string;
    status: string;
    expiresAt: string;
  }> = [];
  registerAuthFixtureTransport(
    baseUrl,
    Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const request = new Request(input, init);
        const path = new URL(request.url).pathname;
        if (request.method === "POST")
          calls.push({
            path,
            body: path.endsWith("/image/upload")
              ? (await request.formData()).get("file")
              : await request.json(),
          });
        switch (`${request.method} ${path}`) {
          case "GET /api/auth/get-session":
            return Response.json(session);
          case "GET /api/auth/organization/list":
            return Response.json([organization]);
          case "GET /api/auth/organization/get-full-organization":
            return Response.json({
              ...organization,
              members: organization.members.map((member) => ({
                ...member,
                role: owner ? member.role : "member",
              })),
            });
          case "GET /api/auth/organization/list-user-invitations":
          case "GET /api/auth/associated-projects":
            return Response.json([]);
          case "GET /api/auth/organization/list-invitations":
            return Response.json(sentInvitations);
          case "GET /api/auth/organization/list-members":
            return Response.json({
              members: organization.members.map((member) => ({
                ...member,
                role: owner ? member.role : "member",
              })),
              total: organization.members.length,
            });
          case "POST /api/auth/organization/update-member-role":
            return Response.json(organization.members[0]);
          case "POST /api/auth/organization/invite-member": {
            const invitation = {
              id: "test-invitation",
              email: "teammate@example.test",
              role: "admin",
              organizationId: organization.id,
              inviterId: session.user.id,
              status: "pending",
              expiresAt: "2040-01-01T00:00:00.000Z",
            };
            sentInvitations.push(invitation);
            return Response.json(invitation);
          }
          case "POST /api/auth/image/upload":
            return Response.json({ url: "/organization-logo.png" });
          case "POST /api/auth/organization/update":
            return Response.json(organization);
          case "GET /api/auth/organization/sso":
            return Response.json(
              removed
                ? null
                : {
                    organizationId: organization.id,
                    providerId: "example-provider",
                    domain: "example.invalid",
                    issuer: "https://example.invalid",
                    clientId: "example-client",
                    enabled: false,
                    domainVerified: false,
                    verificationName: "_example",
                  },
            );
          case "POST /api/auth/organization/sso/delete":
            removed = true;
            return Response.json({ success: true });
          default:
            return new Response(null, { status: 404 });
        }
      },
      { preconnect: () => {} },
    ),
  );
  return { baseUrl, organization, calls };
};

it.effect("validates an invitation and refreshes the member view after sending", () =>
  Effect.gen(function* () {
    const { baseUrl, organization, calls } = fixture("org-invite");
    const play = yield* HtmlPlay.make(Preview, { locale: "en", baseUrl });
    yield* play.click(HtmlLocator.role("button", { name: `${organization.name} ${organization.slug}` }));
    yield* play.click(HtmlLocator.role("menuitem", { name: "Members" }));
    const openInvite = HtmlLocator.role("button", { name: "Invite a member" });
    const submitInvite = HtmlLocator.role("button", { name: "Invite" });
    yield* play.click(openInvite);
    yield* play.submit(submitInvite);
    yield* play.expect(HtmlLocator.role("alert")).toHaveCount(1);
    expect(calls).toEqual([]);

    yield* play.type(HtmlLocator.role("textbox", { name: "Email" }), " teammate@example.test ");
    yield* play.click(HtmlLocator.role("combobox", { name: "Role" }));
    yield* play.click(HtmlLocator.role("option", { name: "Admin" }));
    yield* play.submit(submitInvite);
    expect(calls).toContainEqual({
      path: "/api/auth/organization/invite-member",
      body: { email: "teammate@example.test", role: "admin", organizationId: organization.id },
    });
    yield* play.expect(Locator.text("teammate@example.test")).toHaveCount(1);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect(
  "saves localized contacts and uploads a selected image only on submit",
  () =>
    Effect.gen(function* () {
      const { baseUrl, organization, calls } = fixture("org-profile-contacts");
      const play = yield* HtmlPlay.make(Preview, { locale: "en", baseUrl });
      const trigger = HtmlLocator.role("button", {
        name: `${organization.name} ${organization.slug}`,
      });
      const manage = HtmlLocator.role("menuitem", {
        name: "Manage organization",
      });
      const logo = Locator.and(
        Locator.tag("input"),
        Locator.attr("name", "enLogo"),
      );
      const image = new File(["data"], "example.png", { type: "image/png" });
      yield* play.click(trigger);
      yield* play.click(manage);
      yield* play.change(logo, { files: [image] });
      yield* play.click(HtmlLocator.role("button", { name: "Close" }));
      expect(calls).toEqual([]);
      yield* play.click(trigger);
      yield* play.click(manage);
      yield* play.change(logo, { files: [image] });
      yield* play.click(HtmlLocator.role("button", { name: "Add email" }));
      yield* play.type(HtmlLocator.label("Email"), "office@example.com");
      yield* play.type(Locator.attr("name", "emails.0.en"), "Office");
      yield* play.click(HtmlLocator.role("combobox", { name: "Editing" }));
      yield* play.click(HtmlLocator.role("option", { name: "French" }));
      yield* play.type(Locator.attr("name", "emails.0.fr"), "Bureau");
      yield* play.type(Locator.attr("name", "frName"), "Studio français");
      yield* play.submit(HtmlLocator.role("button", { name: "Save" }));
      expect(calls.map(({ path }) => path)).toEqual([
        "/api/auth/image/upload",
        "/api/auth/organization/update",
      ]);
      expect(calls[1]?.body).toMatchObject({
        organizationId: organization.id,
        data: {
          metadata: {
            emails: [
              {
                email: "office@example.com",
                translations: [
                  { locale: "en", label: "Office" },
                  { locale: "fr", label: "Bureau" },
                ],
              },
            ],
            translations: [
              {
                locale: "en",
                logo: "/organization-logo.png",
                contactEmail: "office@example.com",
              },
              {
                locale: "fr",
                name: "Studio français",
                contactEmail: "office@example.com",
              },
            ],
          },
        },
      });
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("submits each social contact's platform independently", () =>
  Effect.gen(function* () {
    const { baseUrl, organization, calls } = fixture("org-profile-socials");
    const play = yield* HtmlPlay.make(Preview, { locale: "en", baseUrl });
    yield* play.click(
      HtmlLocator.role("button", {
        name: `${organization.name} ${organization.slug}`,
      }),
    );
    yield* play.click(
      HtmlLocator.role("menuitem", { name: "Manage organization" }),
    );

    const add = HtmlLocator.role("button", { name: "Add social profile" });
    const platform = HtmlLocator.role("combobox", { name: "Platform" });
    const remove = HtmlLocator.role("button", { name: "Remove contact method" });
    const second = (locator: Locator.Locator) =>
      Locator.make(`second ${locator.description}`, (root) =>
        locator.all(root).slice(1, 2),
      );

    yield* play.click(add);
    yield* play.type(
      Locator.attr("name", "socials.0.url"),
      "https://github.com/office",
    );
    yield* play.keydown(platform, "ArrowDown");
    yield* play.click(HtmlLocator.role("option", { name: "github" }));
    yield* play.expect(platform).toHaveAttribute("aria-expanded", "false");

    yield* play.click(add);
    yield* play.click(second(platform));
    yield* play.click(HtmlLocator.role("option", { name: "instagram" }));
    yield* play.expect(second(platform)).toHaveText("instagram");
    yield* play.click(second(remove));
    yield* play.click(add);
    yield* play.expect(second(platform)).toHaveText("facebook");
    yield* play.type(
      Locator.attr("name", "socials.1.url"),
      "https://facebook.com/office",
    );

    yield* play.submit(HtmlLocator.role("button", { name: "Save" }));
    expect(calls).toMatchObject([
      {
        path: "/api/auth/organization/update",
        body: {
          data: {
            metadata: {
              socials: [
                { platform: "github", url: "https://github.com/office" },
                { platform: "facebook", url: "https://facebook.com/office" },
              ],
            },
          },
        },
      },
    ]);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect(
  "saves multiple member roles using the selected organization and member",
  () =>
    Effect.gen(function* () {
      const { baseUrl, organization, calls } = fixture("org-role-edit");
      const play = yield* HtmlPlay.make(Preview, { locale: "en", baseUrl });
      yield* play.click(
        HtmlLocator.role("button", {
          name: `${organization.name} ${organization.slug}`,
        }),
      );
      yield* play.click(HtmlLocator.role("menuitem", { name: "Members" }));
      yield* play.click(
        HtmlLocator.role("button", {
          name: `Actions: ${organization.members[0]?.user.name}`,
        }),
      );
      yield* play.click(HtmlLocator.role("menuitem", { name: "Edit roles" }));
      yield* play.click(HtmlLocator.role("combobox", { name: "Role" }));
      yield* play.click(HtmlLocator.role("option", { name: "Admin" }));
      yield* play.submit(HtmlLocator.role("button", { name: "Save roles" }));
      expect(calls).toContainEqual({
        path: "/api/auth/organization/update-member-role",
        body: {
          organizationId: organization.id,
          memberId: organization.members[0]?.id,
          role: ["owner", "admin"],
        },
      });
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("requires confirmation before removing an SSO connection", () =>
  Effect.gen(function* () {
    const { baseUrl, organization, calls } = fixture("org-sso-removal");
    const play = yield* HtmlPlay.make(Preview, { locale: "en", baseUrl });
    yield* play.click(
      HtmlLocator.role("button", {
        name: `${organization.name} ${organization.slug}`,
      }),
    );
    yield* play.click(HtmlLocator.role("menuitem", { name: "Security" }));
    const remove = HtmlLocator.role("button", { name: "Remove connection" });
    yield* play.click(remove);
    yield* play.click(HtmlLocator.role("button", { name: "Cancel" }));
    expect(calls).toEqual([]);
    yield* play.click(remove);
    yield* play.click(
      HtmlLocator.role("button", { name: "Remove SSO connection" }),
    );
    expect(calls).toEqual([
      {
        path: "/api/auth/organization/sso/delete",
        body: { organizationId: organization.id },
      },
    ]);
    yield* play.expect(remove).toHaveCount(0);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("does not show role editing or security management to members", () =>
  Effect.gen(function* () {
    const { baseUrl, organization } = fixture("org-member-gate", false);
    const play = yield* HtmlPlay.make(Preview, { locale: "en", baseUrl });
    yield* play.click(
      HtmlLocator.role("button", {
        name: `${organization.name} ${organization.slug}`,
      }),
    );
    yield* play
      .expect(HtmlLocator.role("menuitem", { name: "Security" }))
      .toHaveCount(0);
    yield* play.click(HtmlLocator.role("menuitem", { name: "Members" }));
    yield* play.click(
      HtmlLocator.role("button", {
        name: `Actions: ${organization.members[0]?.user.name}`,
      }),
    );
    yield* play
      .expect(HtmlLocator.role("menuitem", { name: "Leave organization" }))
      .toHaveCount(1);
    yield* play
      .expect(HtmlLocator.role("menuitem", { name: "Edit roles" }))
      .toHaveCount(0);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
