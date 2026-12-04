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
  RunAdminUserAction,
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
  "only runs eligible moderation after confirmation, retries failures and reloads after success",
  () =>
    Effect.gen(function* () {
      const story = yield* Story.make(model, { baseUrl });
      story.send(Message.ActionRequested({ action: "unban", user }));
      expect(story.model.confirmation).toBeNull();
      story.send(Message.ActionRequested({ action: "ban", user }));
      expect(story.model.pending).toBeNull();

      const request = RunAdminUserAction.make({
        baseUrl,
        action: "ban",
        userId: user.id,
      });
      story.send(Message.ActionConfirmed()).expectExact(request);
      story
        .keepPending(RunAdminUserAction)
        .send(Message.ActionConfirmed())
        .send(Message.ConfirmationDismissed());
      expect(story.model.confirmation?.user.id).toBe(user.id);
      story.resolve(
        RunAdminUserAction,
        Message.ActionFailed({ action: "ban", error: "Denied" }),
      );
      expect(story.model).toMatchObject({
        pending: null,
        confirmationError: "Denied",
        refreshKey: 0,
      });
      story.send(Message.ActionConfirmed()).expectExact(request);
      expect(story.model.confirmationError).toBeNull();
      story.resolve(
        RunAdminUserAction,
        Message.ActionSucceeded({ action: "ban" }),
      );
      expect(story.model).toMatchObject({
        pending: null,
        confirmation: null,
        refreshKey: 1,
      });
    }).pipe(Effect.scoped),
);

it.effect(
  "does not allow impersonation of banned users and reports a failed impersonation outside the dialog",
  () =>
    Effect.gen(function* () {
      const story = yield* Story.make(model, { baseUrl });
      story.send(
        Message.ActionRequested({
          action: "impersonate",
          user: { ...user, banned: true },
        }),
      );
      expect(story.model.pending).toBeNull();
      story
        .send(Message.ActionRequested({ action: "impersonate", user }))
        .expectExact(
          RunAdminUserAction.make({
            baseUrl,
            action: "impersonate",
            userId: user.id,
          }),
        );
      story.resolve(
        RunAdminUserAction,
        Message.ActionFailed({ action: "impersonate", error: "Denied" }),
      );
      expect(story.model).toMatchObject({
        pending: null,
        confirmation: null,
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
