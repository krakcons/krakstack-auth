import { Schema } from "effect";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { organizationSwitcherScenario } from "../organization-switcher/index.preview.js";

export const MemberPreviewProps = Schema.Struct({
  locale: Schema.Literals(["en", "fr"]),
  baseUrl: Schema.String,
  organizationId: Schema.String,
  organizationSlug: Schema.String,
  memberId: Schema.String,
  role: Schema.String,
}).annotate({ identifier: "OrganizationMemberPreviewProps" });

let nextPreview = 0;

export const memberPreview = (locale: "en" | "fr"): typeof MemberPreviewProps.Type => {
  const { organization, session } = organizationSwitcherScenario(locale);
  const baseUrl = `https://members-${++nextPreview}.auth-preview.invalid`;
  const memberId = "preview-colleague";
  const member = {
    id: memberId,
    organizationId: organization.id,
    userId: memberId,
    role: "member",
    createdAt: session.session.createdAt,
    user: {
      ...session.user,
      id: memberId,
      name: "Jane Doe",
      email: "jane@example.invalid",
      role: "user",
    },
  };
  const invitation = {
    id: "preview-invitation",
    email: "teammate@example.invalid",
    role: "member",
    organizationId: organization.id,
    inviterId: session.user.id,
    status: "pending",
    expiresAt: "2099-01-01T00:00:00.000Z",
  };
  registerAuthFixtureTransport(baseUrl, Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      switch (`${request.method} ${new URL(request.url).pathname}`) {
        case "GET /api/auth/organization/list-members":
          return Response.json({ members: [...organization.members, member], total: 2 });
        case "GET /api/auth/organization/list-invitations":
          return Response.json([invitation]);
        case "POST /api/auth/organization/invite-member":
          return Response.json(invitation);
        case "POST /api/auth/organization/update-member-role":
          return Response.json(member);
        default:
          return new Response(null, { status: 404 });
      }
    },
    { preconnect: () => {} },
  ));
  return {
    locale, baseUrl, organizationId: organization.id, organizationSlug: organization.slug,
    memberId, role: member.role,
  };
};
