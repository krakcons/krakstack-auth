import { expect, it } from "@effect/vitest";
import type {
  AuthInvitation,
  FullAuthOrganization,
} from "../../auth/schema.js";
import { previewSession } from "../auth-preview-data.fixture.js";
import { canCancelInvitation, invitationScope } from "./index.js";

const fixture = previewSession("en");
const session = {
  ...fixture,
  session: { ...fixture.session, activeOrganizationId: "active" },
};
const organization: FullAuthOrganization = {
  id: "active",
  slug: "team",
  name: "Team",
  createdAt: session.session.createdAt,
  logo: null,
  parentId: null,
  metadata: null,
  invitations: [],
  members: [
    {
      id: "membership",
      organizationId: "active",
      userId: session.user.id,
      role: "admin",
      createdAt: session.session.createdAt,
      user: session.user,
    },
  ],
};
const provider = {
  baseUrl: "https://auth.example.invalid",
  session,
  organization,
};

it("uses the provider session and matching organization for standalone management", () => {
  expect(invitationScope({}, provider)).toMatchObject({
    organizationId: "active",
    organizationSlug: "team",
    baseUrl: provider.baseUrl,
    canManageMembers: true,
  });
  expect(invitationScope({}, { ...provider, session: null })).toBeUndefined();
});

it("does not infer management permissions across organizations, URLs, or actors", () => {
  expect(invitationScope({ organizationId: "other" }, provider)).toMatchObject({
    organizationId: "other",
    organizationSlug: "other",
    canManageMembers: false,
  });
  const baseUrl = "https://other-auth.example.invalid";
  expect(invitationScope({ baseUrl }, provider)).toBeUndefined();
  expect(
    invitationScope({ baseUrl, organizationId: "active" }, provider),
  ).toMatchObject({
    organizationSlug: "active",
    canManageMembers: false,
  });
  expect(
    invitationScope(
      { organizationId: "active" },
      { ...provider, session: null },
    ),
  ).toMatchObject({
    canManageMembers: false,
  });
  expect(
    invitationScope(
      { baseUrl, organizationId: "active", canManageMembers: true },
      provider,
    ),
  ).toMatchObject({
    canManageMembers: true,
  });
});

it("allows cancellation only for pending, unexpired invitations in the current scope", () => {
  const invitation: AuthInvitation = {
    id: "invite",
    organizationId: "active",
    email: "teammate@example.invalid",
    role: "member",
    inviterId: session.user.id,
    status: "pending",
    expiresAt: new Date("2030-01-01T00:00:00Z"),
  };
  const deadline = invitation.expiresAt.getTime();
  expect(canCancelInvitation(invitation, "active", true, deadline - 1)).toBe(
    true,
  );
  expect(canCancelInvitation(invitation, "active", true, deadline)).toBe(false);
  expect(canCancelInvitation(invitation, "active", false, deadline - 1)).toBe(
    false,
  );
  expect(canCancelInvitation(invitation, "other", true, deadline - 1)).toBe(
    false,
  );
  expect(
    canCancelInvitation(
      { ...invitation, status: "canceled" },
      "active",
      true,
      deadline - 1,
    ),
  ).toBe(false);
});
