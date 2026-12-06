import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { Component, View } from "effect/ui";
import { Story } from "effect/ui/testing";
import {
  adminUsersFamilyKey,
  adminUsersTableBehaviours,
  adminUsersTableOptions,
  AdminUsersTableMessage as Message,
  initialAdminUsersSearch,
  ImpersonateAdminUser,
} from "./index.js";
import { AdminUsersFamilyKey } from "./schema.js";

const model = Component.define(adminUsersTableOptions).make({
  ...adminUsersTableBehaviours,
  view: () => View.text(""),
});

const user = {
  id: "user",
  name: "Demo Doe",
  email: "user@example.invalid",
  banned: false,
};
const baseUrl = "https://admin.example.invalid";

it.effect(
  "routes eligible actions to the selected user's form and reloads only when it saves",
  () =>
    Effect.gen(function* () {
      const story = yield* Story.make(model, { baseUrl });
      story.keepPending("users");
      story.send(Message.ActionRequested({ action: "unban", user }));
      expect(story.model.banSelection).toBeNull();
      story.send(Message.ActionRequested({ action: "ban", user }));
      story.send(Message.ActionRequested({ action: "impersonate", user }));
      const other = { ...user, id: "other", banned: true };
      story.send(Message.ActionRequested({ action: "unban", user: other }));
      expect(story.model).toMatchObject({
        banSelection: { action: "ban", user },
        impersonating: false,
      });
      story.send(Message.BanFormClosed());
      expect(story.model).toMatchObject({ banSelection: null, refreshKey: 0 });
      story.send(Message.ActionRequested({ action: "unban", user: other }));
      expect(story.model.banSelection).toEqual({
        action: "unban",
        user: other,
      });
      story.send(Message.BanFormSaved()).keepPending("users").send(Message.BanFormSaved());
      expect(story.model).toMatchObject({ banSelection: null, refreshKey: 1 });
    }).pipe(Effect.scoped),
);

it.effect(
  "does not allow impersonation of banned users and reports a failed impersonation outside the dialog",
  () =>
    Effect.gen(function* () {
      const story = yield* Story.make(model, { baseUrl });
      story.keepPending("users");
      story.send(
        Message.ActionRequested({
          action: "impersonate",
          user: { ...user, banned: true },
        }),
      );
      expect(story.model.impersonating).toBe(false);
      story
        .send(Message.ActionRequested({ action: "impersonate", user }))
        .expectExact(
          ImpersonateAdminUser.make({
            baseUrl,
            userId: user.id,
          }),
        );
      story.resolve(
        ImpersonateAdminUser,
        Message.ImpersonationFailed({ error: "Denied" }),
      );
      expect(story.model).toMatchObject({
        impersonating: false,
        banSelection: null,
        impersonationError: "Denied",
        refreshKey: 0,
      });
    }).pipe(Effect.scoped),
);

it("scopes the server query by project, preserving filters and refresh identity", () => {
  const search = { ...initialAdminUsersSearch, globalFilter: "demo" };
  const key = adminUsersFamilyKey(search, "project-a", 2);
  expect(Schema.decodeSync(AdminUsersFamilyKey)(key)).toEqual({
    query: { ...search, projectId: "project-a" },
    reloadKey: 2,
  });
  expect(key).not.toBe(adminUsersFamilyKey(search, "project-b", 2));
  expect(key).not.toBe(adminUsersFamilyKey(search, "project-a", 3));
});
