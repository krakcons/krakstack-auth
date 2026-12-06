import { expect, it } from "@effect/vitest";
import { Effect, Redacted, Schema } from "effect";
import { TestClock } from "effect/testing";
import { Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { mockFetch } from "../../../test/fetch.js";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { previewSession } from "../auth-preview-data.fixture.js";
import { KrakstackAuthProvider } from "../auth-provider/html.js";
import { authProviderLayers, GetAuthSession } from "../auth-provider/index.js";
import {
  GetUserButtonAccounts,
  GetUserButtonDeletionPlan,
  GetUserButtonProjects,
  RunUserButtonAction,
  UserButton,
  userButtonLayers,
} from "./html.js";
import { UserButtonPropsSchema } from "./schema.js";

const Message = UiSchema.TaggedEnum({ Received: { value: Schema.String } });
const baseUrl = "https://user-button-sign-out.example.invalid";

const TestPage = Html.component({
  name: "UserButtonTestPage",
  props: UserButtonPropsSchema,
  model: Schema.String,
  message: Message,
}).make({
  init: () => "",
  update: (_$, { value }) => value,
  view: (h, model) =>
    KrakstackAuthProvider(h, {
      props: {
        enabled: true,
        loadConfig: false,
        baseUrl: h.props.baseUrl ?? baseUrl,
      },
      view: () =>
        h.div.children(
          UserButton(h, {
            props: { signOutRedirect: "/signed-out", ...h.props },
            onEmit: {
              DialogChanged: ({ dialog }) =>
                Message.Received({ value: dialog ?? "" }),
              SignedOut: ({ href }) => Message.Received({ value: href }),
              ImpersonationStopped: () =>
                Message.Received({ value: "stopped" }),
            },
          }),
          h.output.attr("aria-label", "Host event").children(model),
        ),
    }),
});

it.effect(
  "routes a keyboard menu pick to the host and waits for sign-out to succeed before navigating",
  () =>
    Effect.gen(function* () {
      let signedOut = false;
      registerAuthFixtureTransport(
        baseUrl,
        Object.assign(
          async () => {
            signedOut = true;
            return Response.json({ success: true });
          },
          { preconnect: () => {} },
        ),
      );
      const page = TestPage.pipe(
        Component.provide([
          ...authProviderLayers.filter(
            (layer) => layer !== GetAuthSession.live,
          ),
          GetAuthSession.toLayer(() =>
            Effect.sync(() =>
              Redacted.make(signedOut ? null : previewSession("en")),
            ),
          ),
          ...userButtonLayers.filter(
            (
              layer,
            ): layer is Exclude<
              typeof layer,
              | typeof GetAuthSession.live
              | typeof GetUserButtonProjects.live
              | typeof RunUserButtonAction.live
            > =>
              layer !== GetAuthSession.live &&
              layer !== GetUserButtonProjects.live &&
              layer !== RunUserButtonAction.live,
          ),
          GetUserButtonProjects.toLayer(() => Effect.succeed([])),
          RunUserButtonAction.live,
        ]),
      );
      const play = yield* HtmlPlay.make(page, { dialog: null });
      const trigger = HtmlLocator.role("button", { name: "Open user menu" });
      const hostEvent = HtmlLocator.role("status", { name: "Host event" });
      yield* play.keydown(trigger, "ArrowDown");
      yield* play.click(HtmlLocator.role("menuitem", { name: "Account" }));
      yield* play.expect(hostEvent).toHaveText("account");
      yield* play
        .expect(HtmlLocator.role("dialog", { name: "Account" }))
        .toBeAbsent();
      yield* play.click(trigger);
      yield* play.click(HtmlLocator.role("menuitem", { name: "Log out" }));
      yield* play.expect(hostEvent).toHaveText("/signed-out");
      yield* play.expect(trigger).toBeAbsent();
    }).pipe(
      Effect.scoped,
      Effect.provide(TestHost.layer()),
      TestClock.withLive,
    ),
);

const fixturePage = TestPage.pipe(
  Component.provide([
    ...authProviderLayers.filter((layer) => layer !== GetAuthSession.live),
    ...userButtonLayers.filter(
      (layer) =>
        layer !== GetAuthSession.live &&
        layer !== GetUserButtonProjects.live &&
        layer !== GetUserButtonAccounts.live &&
        layer !== GetUserButtonDeletionPlan.live,
    ),
    GetAuthSession.toLayer(() =>
      Effect.succeed(Redacted.make(previewSession("en"))),
    ),
    GetUserButtonProjects.toLayer(() => Effect.succeed([])),
    GetUserButtonAccounts.toLayer(({ baseUrl }) =>
      Effect.succeed(
        baseUrl === "https://user-button-no-password.example.invalid"
          ? []
          : [{ id: "credential", accountId: "user", providerId: "credential" }],
      ),
    ),
    GetUserButtonDeletionPlan.toLayer(({ baseUrl }) =>
      Effect.succeed({
        projects: [],
        organizations: baseUrl?.includes("blocked")
          ? [{ id: "org", name: "Owned organization", personal: false }]
          : [],
        adminAccount: false,
      }),
    ),
  ]),
);

it.effect(
  "opens an uncontrolled account panel with the trigger hidden and retains contacts on a rejected update",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://user-button-profile.example.invalid";
      const updates: unknown[] = [];
      registerAuthFixtureTransport(
        baseUrl,
        Object.assign(
          async (input: RequestInfo | URL, init?: RequestInit) => {
            updates.push(await new Request(input, init).json());
            return Response.json(
              { message: "Update rejected for this account." },
              { status: 400 },
            );
          },
          { preconnect: () => {} },
        ),
      );
      const play = yield* HtmlPlay.make(fixturePage, {
        baseUrl,
        hideTrigger: true,
        defaultDialog: "account",
      });
      yield* play
        .expect(HtmlLocator.role("button", { name: "Open user menu" }))
        .toBeAbsent();
      yield* play.type(HtmlLocator.label("Name"), "   ");
      yield* play.click(HtmlLocator.role("button", { name: "Submit" }));
      yield* play.expect(HtmlLocator.role("alert")).toHaveText("Enter a name.");
      expect(updates).toEqual([]);
      yield* play.click(HtmlLocator.role("button", { name: "Add website" }));
      yield* play.type(HtmlLocator.label("URL"), "https://example.com");
      yield* play.type(HtmlLocator.label("Label"), "My site");
      yield* play.click(
        HtmlLocator.role("button", { name: "Add social profile" }),
      );
      const platform = HtmlLocator.role("combobox", { name: "Platform" });
      yield* play.expect(platform).toHaveText("linkedin");
      yield* play.keydown(platform, "ArrowDown");
      yield* play.click(HtmlLocator.role("option", { name: "github" }));
      yield* play.expect(platform).toHaveAttribute("aria-expanded", "false");
      yield* play.type(
        Locator.and(
          HtmlLocator.label("URL"),
          Locator.attr("name", /^socials-/),
        ),
        "https://github.com/example",
      );
      yield* play.type(
        Locator.and(
          HtmlLocator.label("Label"),
          Locator.attr("name", /^socials-/),
        ),
        "My code",
      );
      yield* play.type(HtmlLocator.label("Name"), "New Name");
      yield* play.click(HtmlLocator.role("button", { name: "Submit" }));
      yield* play
        .expect(HtmlLocator.role("alert"))
        .toHaveText("Update rejected for this account.");
      yield* play.expect(HtmlLocator.label("Name")).toHaveValue("New Name");
      yield* play.expect(platform).toHaveText("github");
      yield* play
        .expect(
          Locator.and(
            HtmlLocator.label("URL"),
            Locator.attr("name", /^websites-/),
          ),
        )
        .toHaveAttribute("value", "https://example.com");
      expect(updates).toEqual([
        expect.objectContaining({
          name: "New Name",
          metadata: expect.objectContaining({
            websites: [
              {
                url: "https://example.com",
                translations: [{ locale: "en", label: "My site" }],
              },
            ],
            socials: [
              {
                url: "https://github.com/example",
                platform: "github",
                translations: [{ locale: "en", label: "My code" }],
              },
            ],
          }),
        }),
      ]);
    }).pipe(
      Effect.scoped,
      Effect.provide(TestHost.layer()),
      TestClock.withLive,
    ),
);

it.effect(
  "shows the new password form as soon as the Password panel opens",
  () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(fixturePage, {
        baseUrl: "https://user-button-no-password.example.invalid",
        defaultDialog: "security",
        hideTrigger: true,
      });
      yield* play.click(
        HtmlLocator.role("button", {
          name: "Password: Not connected",
          expanded: false,
        }),
      );
      yield* play
        .expect(HtmlLocator.role("button", { name: "Set password" }))
        .toExist();
      yield* play.fire(HtmlLocator.label("New password"), "submit", {
        fields: { password: "" },
      });
      yield* play
        .expect(HtmlLocator.role("alert"))
        .toHaveText("Could not set your password.");
    }).pipe(
      Effect.scoped,
      Effect.provide(TestHost.layer()),
      TestClock.withLive,
    ),
);

it.effect(
  "changes a connected credential's password from the security panel",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://user-button-security.example.invalid";
      const updates: unknown[] = [];
      registerAuthFixtureTransport(
        baseUrl,
        Object.assign(
          async (input: RequestInfo | URL, init?: RequestInit) => {
            const request = new Request(input, init);
            expect(new URL(request.url).pathname).toBe(
              "/api/auth/change-password",
            );
            updates.push(await request.json());
            return Response.json({
              token: null,
              user: previewSession("en").user,
            });
          },
          { preconnect: () => {} },
        ),
      );
      const play = yield* HtmlPlay.make(fixturePage, {
        baseUrl,
        defaultDialog: "security",
        hideTrigger: true,
      });
      yield* play.click(
        HtmlLocator.role("button", { name: /^Password\b/, expanded: false }),
      );
      yield* play.click(HtmlLocator.role("button", { name: /^Change$/ }));
      yield* play.fire(HtmlLocator.label("Current password"), "submit", {
        fields: { current: "old-password", next: "new-password" },
      });
      yield* play
        .expect(
          Locator.inside(
            HtmlLocator.role("dialog"),
            HtmlLocator.role("status"),
          ),
        )
        .toHaveText("Your password has been updated.");
      expect(updates).toEqual([
        { currentPassword: "old-password", newPassword: "new-password" },
      ]);
    }).pipe(
      Effect.scoped,
      Effect.provide(TestHost.layer()),
      TestClock.withLive,
    ),
);

it.effect(
  "enrolls and verifies a new authenticator without retaining the backup codes",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://user-button-totp.example.invalid";
      const requests: unknown[] = [];
      registerAuthFixtureTransport(
        baseUrl,
        mockFetch(async (input, init) => {
          const request = new Request(input, init);
          requests.push(await request.json());
          return new URL(request.url).pathname.endsWith("/two-factor/enable")
            ? Response.json({
                totpURI:
                  "otpauth://totp/Test:user?secret=JBSWY3DPEHPK3PXP&issuer=Test",
                backupCodes: ["example-backup"],
              })
            : Response.json({
                user: { ...previewSession("en").user, twoFactorEnabled: true },
              });
        }),
      );
      const play = yield* HtmlPlay.make(fixturePage, {
        baseUrl,
        defaultDialog: "security",
        hideTrigger: true,
      });
      const twoFactor = HtmlLocator.role("button", {
        name: /^Authenticator app\b/,
        expanded: false,
      });
      yield* play.click(twoFactor);
      yield* play.click(HtmlLocator.role("button", { name: "Enable" }));
      yield* play.fire(HtmlLocator.label("Password"), "submit", {
        fields: { password: "" },
      });
      yield* play
        .expect(HtmlLocator.role("alert"))
        .toHaveText("Could not start two-factor setup.");
      expect(requests).toEqual([]);
      yield* play.fire(HtmlLocator.label("Password"), "submit", {
        fields: { password: "current-password" },
      });
      yield* play
        .expect(HtmlLocator.role("img"))
        .toHaveAccessibleName("Scan this QR code");
      yield* play
        .expect(HtmlLocator.role("listitem"))
        .toHaveText("example-backup");
      yield* play.click(
        HtmlLocator.role("button", { name: /^Password\b/, expanded: false }),
      );
      yield* play
        .expect(HtmlLocator.role("img", { hidden: true }))
        .toBeAbsent();
      yield* play
        .expect(HtmlLocator.role("listitem", { hidden: true }))
        .toBeAbsent();
      yield* play.click(twoFactor);
      yield* play.expect(HtmlLocator.label("Authentication code")).toBeAbsent();
      yield* play.click(HtmlLocator.role("button", { name: "Enable" }));
      yield* play.fire(HtmlLocator.label("Password"), "submit", {
        fields: { password: "current-password" },
      });
      yield* play.fire(HtmlLocator.label("Authentication code"), "submit", {
        fields: { code: "123456" },
      });
      yield* play.expect(HtmlLocator.role("img")).toBeAbsent();
      yield* play.expect(HtmlLocator.role("listitem")).toBeAbsent();
      expect(requests).toEqual([
        { password: "current-password" },
        { password: "current-password" },
        { code: "123456" },
      ]);
    }).pipe(
      Effect.scoped,
      Effect.provide(TestHost.layer()),
      TestClock.withLive,
    ),
);

it.effect(
  "blocks deletion for owners and emits the existing sign-out event only after completion is acknowledged",
  () =>
    Effect.gen(function* () {
      const blocked = yield* HtmlPlay.make(fixturePage, {
        baseUrl: "https://user-button-deletion-blocked.example.invalid",
        hideTrigger: true,
        defaultDialog: "deleteAccount",
      });
      yield* blocked
        .expect(HtmlLocator.role("alert"))
        .toHaveText(
          "Transfer ownership or delete these in the organization switcher. Shared personal organizations need support.",
        );
      yield* blocked
        .expect(HtmlLocator.role("button", { name: "Delete account" }))
        .toBeAbsent();

      const baseUrl = "https://user-button-deletion.example.invalid";
      const deletes: unknown[] = [];
      registerAuthFixtureTransport(
        baseUrl,
        Object.assign(
          async (input: RequestInfo | URL, init?: RequestInit) => {
            const request = new Request(input, init);
            expect(new URL(request.url).pathname).toBe("/api/auth/delete-user");
            deletes.push(await request.json());
            return Response.json({ success: true, message: "deleted" });
          },
          { preconnect: () => {} },
        ),
      );
      const play = yield* HtmlPlay.make(fixturePage, {
        baseUrl,
        hideTrigger: true,
        defaultDialog: "deleteAccount",
      });
      const confirm = HtmlLocator.label("Type DELETE to confirm");
      yield* play.type(confirm, "DELETE");
      yield* play.fire(confirm, "submit", {
        fields: { confirmation: "DELETE" },
      });
      yield* play
        .expect(HtmlLocator.role("status", { name: "Host event" }))
        .toHaveText("");
      yield* play.click(HtmlLocator.role("button", { name: /^Done$/ }));
      yield* play
        .expect(HtmlLocator.role("status", { name: "Host event" }))
        .toHaveText("/signed-out");
      expect(deletes).toEqual([{}]);
    }).pipe(
      Effect.scoped,
      Effect.provide(TestHost.layer()),
      TestClock.withLive,
    ),
);
