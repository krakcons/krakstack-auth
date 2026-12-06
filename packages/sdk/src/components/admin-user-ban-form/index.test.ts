import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { Component, View } from "effect/ui";
import { Story } from "effect/ui/testing";
import {
  adminUserBanFormBehaviours,
  adminUserBanFormOptions,
  AdminUserBanFormEvents as Events,
  AdminUserBanFormMessage as Message,
  SaveAdminUserBan,
} from "./index.js";

const Model = Component.define(adminUserBanFormOptions).make({
  ...adminUserBanFormBehaviours,
  view: () => View.text(""),
});
const user = {
  id: "demo",
  name: "Demo",
  email: "demo@example.invalid",
  banned: false,
};
const baseUrl = "https://admin-ban.example.invalid";

it.effect(
  "guards eligibility and duplicate submits, and retries after failure",
  () =>
    Effect.gen(function* () {
      const denied = yield* Story.make(Model, { action: "unban", user });
      denied.send(Message.Submitted());
      expect(denied.model.pending).toBe(false);

      const story = yield* Story.make(Model, { baseUrl, action: "ban", user });
      const command = SaveAdminUserBan.make({
        baseUrl,
        action: "ban",
        userId: user.id,
      });
      story.send(Message.Submitted()).expectExact(command);
      story
        .keepPending(SaveAdminUserBan)
        .send(Message.Submitted())
        .send(Message.Dismissed());
      expect(story.model.pending).toBe(true);
      story.resolve(SaveAdminUserBan, Message.Failed({ error: "Denied" }));
      expect(story.model).toEqual({ pending: false, error: "Denied" });
      story.send(Message.Submitted()).expectExact(command);
      expect(story.model).toEqual({ pending: true, error: null });
      story
        .resolve(SaveAdminUserBan, Message.Succeeded())
        .emitted(Events.Saved());
      expect(story.model).toEqual({ pending: false, error: null });
      story.send(Message.Dismissed()).emitted(Events.Closed());
    }).pipe(Effect.scoped),
);
