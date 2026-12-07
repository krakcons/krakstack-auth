import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { Component, View } from "effect/ui";
import { Story } from "effect/ui/testing";
import {
  memberRolesFormBehaviours,
  MemberRolesFormMessage as Message,
  memberRolesFormOptions,
} from "./index.js";
import { MemberRolesFormEvent as Event, type MemberRolesFormProps } from "./schema.js";

const MemberRolesForm = Component.define(memberRolesFormOptions).make({
  ...memberRolesFormBehaviours,
  view: () => View.text(""),
});

const props: MemberRolesFormProps = {
  roles: [
    { value: "reviewer", label: "Reviewer" },
    { value: "editor", label: "Editor" },
  ],
  defaultValue: ["reviewer"],
};
const submit = Message.Submitted();

it.effect("manages and submits a project role draft", () =>
  Effect.gen(function* () {
    const story = yield* Story.make(MemberRolesForm, props);
    expect(story.model.roles).toEqual(["reviewer"]);
    story
      .send(Message.Changed({ roles: ["editor"] }))
      .emitted(Event.Changed({ roles: ["editor"] }));
    expect(story.model.roles).toEqual(["editor"]);
    story.send(submit).emitted(Event.Submit({ roles: ["editor"] }));
  }).pipe(Effect.scoped),
);

it.effect("does not replace a controlled selection", () =>
  Effect.gen(function* () {
    const story = yield* Story.make(MemberRolesForm, { ...props, value: [] });
    story
      .send(Message.Changed({ roles: ["editor"] }))
      .emitted(Event.Changed({ roles: ["editor"] }));
    story.send(submit).emitted(Event.Submit({ roles: [] }));
  }).pipe(Effect.scoped),
);

it.effect("ignores submission while busy or disabled", () =>
  Effect.gen(function* () {
    for (const state of [{ pending: true }, { submitDisabled: true }]) {
      const story = yield* Story.make(MemberRolesForm, { ...props, ...state });
      const listener = story.send(submit);
      expect(() => listener.emitted(Event.Submit({ roles: ["reviewer"] }))).toThrow();
    }
  }).pipe(Effect.scoped),
);
