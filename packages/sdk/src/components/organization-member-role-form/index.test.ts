import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { Component, View } from "effect/ui";
import { Story } from "effect/ui/testing";
import {
  RoleEditorMessage,
  organizationMemberRoleFormBehaviours,
  organizationMemberRoleFormOptions,
} from "./index.js";

const RoleEditorModel = Component.define(organizationMemberRoleFormOptions).make({
  ...organizationMemberRoleFormBehaviours,
  view: () => View.text(""),
});

it.effect("keeps an empty role draft in the editor and rejects its submission", () =>
  Effect.gen(function* () {
    const story = yield* Story.make(RoleEditorModel, {
      organizationId: "org",
      memberId: "member",
      role: "admin, support",
    });
    expect(story.model.roles).toEqual(["admin", "support"]);
    story.send(RoleEditorMessage.Changed({ roles: [] }));
    story.send(RoleEditorMessage.Submitted({}));
    expect(story.model.roles).toEqual([]);
    expect(story.model.status).toBe("invalid");
  }).pipe(Effect.scoped),
);
