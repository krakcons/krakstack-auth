import {
  previewOrganizationId,
  previewSession,
} from "../auth-preview-data.fixture.js";
import { registerAuthFixtureTransport } from "../auth-client-api.js";

let nextPreview = 0;

export const registerOrganizationInvitationsPreview = (locale: "en" | "fr") => {
  const baseUrl = `https://organization-invitations-${++nextPreview}.auth-preview.invalid`;
  const fixture = previewSession(locale);
  const organizationId = previewOrganizationId;
  const session = {
    ...fixture,
    session: { ...fixture.session, activeOrganizationId: organizationId },
  };
  const organization = {
    id: organizationId,
    slug: organizationId,
    name: "Studio",
    createdAt: session.session.createdAt,
    logo: null,
    metadata: null,
    parentId: null,
    invitations: [],
    members: [
      {
        id: "demo-member",
        organizationId,
        userId: session.user.id,
        createdAt: session.session.createdAt,
        role: "member",
        user: session.user,
      },
    ],
  };
  const invitations = [
    {
      id: "pending",
      email: "jane.doe@example.invalid",
      expiresAt: "2099-01-01T00:00:00.000Z",
    },
    {
      id: "expired",
      email: "alex.lee@example.invalid",
      expiresAt: "2020-01-01T00:00:00.000Z",
    },
  ].map((invitation) => ({
    organizationId,
    inviterId: "demo-owner",
    role: "member",
    status: "pending",
    ...invitation,
  }));
  registerAuthFixtureTransport(
    baseUrl,
    Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const request = new Request(input, init);
        switch (`${request.method} ${new URL(request.url).pathname}`) {
          case "GET /api/auth/get-session":
            return Response.json(session);
          case "GET /api/auth/organization/get-full-organization":
            return Response.json(organization);
          case "GET /api/auth/organization/list-invitations":
            return Response.json(invitations);
          default:
            return new Response(null, { status: 404 });
        }
      },
      { preconnect: () => {} },
    ),
  );
  return baseUrl;
};
