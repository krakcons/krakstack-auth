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
  visibleOrganizations,
} from "./index.js";
import { decodeOrganizationSsoForm } from "../organization-security-settings/index.js";

const SwitcherModel = Component.define(organizationSwitcherOptions).make({
  ...organizationSwitcherBehaviours,
  view: () => View.text(""),
});

it("normalizes SSO connection fields without modifying the client secret", () => {
  const fields = {
    issuer: " https://idp.example.test ",
    domain: " example.test ",
    clientId: " example-client ",
    clientSecret: " example-secret ",
  };
  expect(decodeOrganizationSsoForm(fields)).toMatchObject({
    _tag: "Some",
    value: {
      issuer: "https://idp.example.test",
      domain: "example.test",
      clientId: "example-client",
      clientSecret: fields.clientSecret,
    },
  });
  expect(decodeOrganizationSsoForm({ ...fields, clientId: " " })._tag).toBe("None");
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

it.effect("ignores dismissal while an organization profile save is pending", () =>
  Effect.gen(function* () {
    const form = yield* Story.make(SwitcherModel, { defaultDialog: "manage" });
    form.send(OrganizationSwitcherMessage.ProfilePendingChanged({ pending: true }));
    form.send(OrganizationSwitcherMessage.DialogRequested({ dialog: null }));
    expect(currentDialog({}, form.model)).toBe("manage");
    form.send(OrganizationSwitcherMessage.ProfilePendingChanged({ pending: false }));
    form.send(OrganizationSwitcherMessage.DialogRequested({ dialog: null }))
      .emitted(OrganizationSwitcherEvent.DialogChanged({ dialog: null }));
    expect(currentDialog({}, form.model)).toBeNull();
  }).pipe(Effect.scoped),
);

it("keeps one switcher option per organization ID in list order", () => {
  const first = { id: "a", name: "First" };
  const other = { id: "b", name: "Other" };
  const organizations = [first, other, { id: "a", name: "Duplicate" }];
  expect(visibleOrganizations(organizations)).toEqual([first, other]);
  expect(visibleOrganizations(organizations, ["a"])).toEqual([first]);
});
