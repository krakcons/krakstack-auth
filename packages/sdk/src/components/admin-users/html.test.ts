import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { AdminUsersTable } from "./html.js";
import { initialAdminUsersSearch } from "./index.js";
import { adminUsersPreview, adminUsersPreviewRows } from "./index.preview.js";

it.effect(
  "confirms a scoped ban, refreshes server data, and offers unban",
  () =>
    Effect.gen(function* () {
      const baseUrl = "https://admin-users-table-test.example.invalid";
      const [user] = adminUsersPreviewRows("en");
      const requests: Array<string> = [];
      let banned = false;
      registerAuthFixtureTransport(
        baseUrl,
        Object.assign(
          async (...[input, init]: Parameters<typeof globalThis.fetch>) => {
            const request = new Request(input, init);
            const url = new URL(request.url);
            if (url.pathname === "/api/auth/admin/users") {
              requests.push(`list:${url.searchParams.get("projectId")}`);
              return Response.json({
                data: [{ ...user, banned }],
                meta: { page: 0, pageSize: 100, total: 1, pageCount: 1 },
              });
            }
            if (
              url.pathname === "/api/auth/admin/ban-user" &&
              request.method === "POST"
            ) {
              expect(await request.json()).toEqual({ userId: user.id });
              requests.push("ban");
              banned = true;
              return Response.json({
                user: { ...user, updatedAt: user.createdAt, banned },
              });
            }
            return new Response(null, { status: 404 });
          },
          { preconnect: () => {} },
        ),
      );
      const play = yield* HtmlPlay.make(AdminUsersTable, {
        baseUrl,
        projectId: "demo",
      });
      const actions = HtmlLocator.role("button", {
        name: `Actions: ${user.email}`,
      });
      yield* play.click(actions);
      yield* play.click(HtmlLocator.role("menuitem", { name: "Ban" }));
      expect(requests).toEqual(["list:demo"]);
      yield* play
        .expect(HtmlLocator.role("alertdialog", { name: "Ban user" }))
        .toExist();
      yield* play.click(HtmlLocator.role("button", { name: "Ban" }));
      yield* play.click(actions);
      yield* play
        .expect(HtmlLocator.role("menuitem", { name: "Unban" }))
        .toExist();
      expect(requests).toEqual(["list:demo", "ban", "list:demo"]);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("honors host-owned search when the route changes A → B → A", () =>
  Effect.gen(function* () {
    const props = adminUsersPreview("en");
    const john = { ...initialAdminUsersSearch, globalFilter: "john" };
    const jane = { ...initialAdminUsersSearch, globalFilter: "jane" };
    const play = yield* HtmlPlay.make(AdminUsersTable, {
      ...props,
      search: john,
    });
    const johnRow = HtmlLocator.role("row", {
      name: /john.doe@example.invalid/,
    });
    const janeRow = HtmlLocator.role("row", {
      name: /jane.doe@example.invalid/,
    });
    yield* play.expect(johnRow).toExist();
    play.root.setProps({ ...props, search: jane });
    yield* play.expect(janeRow).toExist();
    play.root.setProps({ ...props, search: john });
    yield* play.expect(johnRow).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
