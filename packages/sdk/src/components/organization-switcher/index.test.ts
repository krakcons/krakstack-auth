import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { Component, View } from "effect/ui";
import { Story } from "effect/ui/testing";
import {
  currentDialog,
  organizationSwitcherBehaviours,
  organizationSwitcherOptions,
  OrganizationSwitcherEvent,
  OrganizationSwitcherMessage,
  profileAction,
  visibleOrganizations,
} from "./index.js";

const SwitcherModel = Component.define(organizationSwitcherOptions).make({
  ...organizationSwitcherBehaviours,
  view: () => View.text(""),
});

it.effect("preserves host-owned dialogs and changes uncontrolled dialogs", () =>
  Effect.gen(function* () {
    const controlledProps = { dialog: "members" } as const;
    const controlled = yield* Story.make(SwitcherModel, controlledProps);
    controlled
      .send(OrganizationSwitcherMessage.DialogRequested({ dialog: null }))
      .emitted(OrganizationSwitcherEvent.DialogChanged({ dialog: null }));
    expect(currentDialog(controlledProps, controlled.model)).toBe("members");
    const uncontrolled = yield* Story.make(SwitcherModel, {
      defaultDialog: "create",
    });
    expect(currentDialog({}, uncontrolled.model)).toBe("create");
    uncontrolled
      .send(OrganizationSwitcherMessage.DialogRequested({ dialog: null }))
      .emitted(OrganizationSwitcherEvent.DialogChanged({ dialog: null }));
    expect(currentDialog({}, uncontrolled.model)).toBeNull();
  }).pipe(Effect.scoped),
);

it("allows only explicitly listed organizations when an allowlist is provided", () => {
  const organizations = [{ id: "a" }, { id: "b" }];
  expect(visibleOrganizations(organizations)).toEqual(organizations);
  expect(visibleOrganizations(organizations, [])).toEqual([]);
  expect(visibleOrganizations(organizations, ["b"])).toEqual([{ id: "b" }]);
});

it("keeps one switcher option per organization ID in list order", () => {
  const first = { id: "a", name: "First" };
  const other = { id: "b", name: "Other" };
  const organizations = [first, other, { id: "a", name: "Duplicate" }];
  expect(visibleOrganizations(organizations)).toEqual([first, other]);
  expect(visibleOrganizations(organizations, ["a"])).toEqual([first]);
});

it("validates profile names and preserves existing metadata on edits", () => {
  expect(profileAction({ enName: "", frName: " ", slug: "" }, "fr")).toEqual({
    _tag: "InvalidProfile",
    field: "name",
  });
  expect(
    profileAction({ enName: "Updated", frName: "", slug: "" }, "fr", {
      id: "a",
      name: "Original",
      slug: "original",
      metadata: {
        integration: true,
        translations: [{ locale: "en", name: "Original", icon: "logo.svg" }],
      },
    }),
  ).toMatchObject({
    _tag: "Manage",
    organizationId: "a",
    name: "Updated",
    slug: "updated",
    metadata: {
      integration: true,
      translations: [{ locale: "en", name: "Updated", icon: "logo.svg" }],
    },
  });
});
