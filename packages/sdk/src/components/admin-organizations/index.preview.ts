import { m } from "@/paraglide/messages";
import { Schema } from "effect";
import { AdminOrganizationListQuery } from "../../admin/schema.js";
import { registerAuthFixtureTransport } from "../auth-client-api.js";
import {
  previewOrganizationId,
  previewSession,
} from "../auth-preview-data.fixture.js";

type Locale = "en" | "fr";
const date = "2026-01-01T00:00:00.000Z";

export const adminOrganizationsPreview = (locale: Locale) => {
  const baseUrl = `https://admin-organizations-${locale}.auth-preview.invalid`;
  const session = previewSession(locale);
  const organization = {
    id: previewOrganizationId,
    name: m.component_docs_demo_organization({}, { locale }),
    slug: previewOrganizationId,
    memberCount: 1,
    memberPreviews: [
      {
        id: session.user.id,
        name: session.user.name,
        image: null,
        role: "owner",
      },
    ],
    projects: [
      {
        id: "demo",
        name: m.component_docs_demo_project({}, { locale }),
        logo: null,
      },
    ],
    createdAt: date,
  };
  const rows = [
    organization,
    {
      id: "demo-personal",
      name: session.user.name,
      slug: session.user.id,
      userId: session.user.id,
      createdAt: date,
    },
  ];

  registerAuthFixtureTransport(
    baseUrl,
    Object.assign(
      async (...[input, init]: Parameters<typeof globalThis.fetch>) => {
        const request = new Request(input, init);
        const url = new URL(request.url);
        if (url.origin === baseUrl && request.method === "GET") {
          if (url.pathname === "/api/auth/get-session")
            return Response.json(session);
          if (url.pathname === "/api/auth/admin/organizations") {
            const { page, pageSize, globalFilter } = Schema.decodeSync(
              AdminOrganizationListQuery,
            )(Object.fromEntries(url.searchParams));
            const search = globalFilter?.trim().toLowerCase() ?? "";
            const matching = rows.filter((row) =>
              `${row.name} ${row.slug}`.toLowerCase().includes(search),
            );
            return Response.json({
              data: matching.slice(page * pageSize, (page + 1) * pageSize),
              meta: {
                page,
                pageSize,
                total: matching.length,
                pageCount: Math.ceil(matching.length / pageSize),
              },
            });
          }
        }
        return Response.json(
          { message: m.component_docs_demo_blocked({}, { locale }) },
          { status: 400 },
        );
      },
      { preconnect: () => {} },
    ),
  );
  return { baseUrl, locale, projectId: "demo", loadConfig: false };
};
