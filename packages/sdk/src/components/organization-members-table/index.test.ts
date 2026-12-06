import { expect, it } from "@effect/vitest";
import type { FullAuthOrganization } from "../../auth/schema.js";
import { previewSession } from "../auth-preview-data.fixture.js";
import { memberTableScope } from "./index.js";

it("only reads the member identity and privileges from the matching auth server", () => {
  const fixture = previewSession("en");
  const organization: FullAuthOrganization = {
    id: "team",
    slug: "internal-team",
    name: "Internal Team",
    createdAt: fixture.session.createdAt,
    invitations: [],
    members: [{
      id: "member",
      organizationId: "team",
      userId: fixture.user.id,
      user: fixture.user,
      role: "owner",
      createdAt: fixture.session.createdAt,
    }],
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
  expect(memberTableScope({ baseUrl, organizationId: "team", canManageMembers: true }, provider).canManageMembers).toBe(true);
});
