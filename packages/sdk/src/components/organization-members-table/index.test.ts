import { expect, it } from "@effect/vitest";
import type { FullAuthOrganization } from "../../auth/schema.js";
import { previewSession } from "../auth-preview-data.fixture.js";
import { organizationSwitcherMessages } from "../organization-switcher/messages.js";
import { memberTableScope, organizationMemberRows } from "./index.js";

it("only reads the member identity and privileges from the matching auth server", () => {
  const fixture = previewSession("en");
  const organization: FullAuthOrganization = {
    id: "team",
    slug: "internal-team",
    name: "Internal Team",
    createdAt: fixture.session.createdAt,
    invitations: [],
    members: [
      {
        id: "member",
        organizationId: "team",
        userId: fixture.user.id,
        user: fixture.user,
        role: "owner",
        createdAt: fixture.session.createdAt,
      },
    ],
  };
  const provider = {
    baseUrl: "https://primary.example.invalid",
    session: { ...fixture, session: { ...fixture.session, activeOrganizationId: "team" } },
    organization,
  };
  expect(memberTableScope({}, provider)).toMatchObject({
    organizationId: "team",
    currentUserId: fixture.user.id,
    canManageMembers: true,
  });
  const baseUrl = "https://other.example.invalid";
  expect(memberTableScope({ baseUrl }, provider).organizationId).toBeUndefined();
  expect(memberTableScope({ baseUrl, organizationId: "team" }, provider)).toMatchObject({
    organizationId: "team",
    organizationSlug: "team",
    currentUserId: undefined,
    canManageMembers: false,
  });
  expect(
    memberTableScope({ baseUrl, organizationId: "team", canManageMembers: true }, provider)
      .canManageMembers,
  ).toBe(true);
});

it("exposes leave only for self and never exposes removal for an owner", () => {
  const { user, session } = previewSession("en");
  const member = {
    id: "self",
    userId: user.id,
    organizationId: "team",
    user,
    role: "admin",
    createdAt: session.createdAt,
  };
  const members = [
    member,
    { ...member, id: "owner", userId: "other-owner", role: "owner,member" },
    { ...member, id: "peer", userId: "other-peer", role: "member" },
  ];
  const messages = organizationSwitcherMessages(undefined, "en");
  const rows = (canManageMembers: boolean) =>
    organizationMemberRows(members, { canManageMembers, currentUserId: user.id }, messages);

  expect(rows(true).map(({ actionIds }) => actionIds)).toEqual([
    ["roles", "leave"],
    ["roles"],
    ["roles", "remove"],
  ]);
  expect(rows(false).map(({ actionIds }) => actionIds)).toEqual([["leave"], [], []]);
});
