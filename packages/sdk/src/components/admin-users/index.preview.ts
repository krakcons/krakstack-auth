import { registerAuthFixtureTransport } from "../auth-client-api.js";
import { m } from "@/paraglide/messages";

type Locale = "en" | "fr";

const date = "2026-01-01T00:00:00.000Z";

export const adminUsersPreviewRows = (locale: Locale) =>
  [
    {
      id: "demo-john-doe",
      name: "John Doe",
      email: "john.doe@example.invalid",
      emailVerified: true,
      image: null,
      role: "admin",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: date,
      lastSignedIn: date,
      organizations: [
        {
          id: "demo-studio",
          name: m.component_docs_demo_organization({}, { locale }),
          logo: null,
        },
      ],
      projects: [
        {
          id: "demo",
          name: m.component_docs_demo_project({}, { locale }),
          logo: null,
        },
      ],
    },
    {
      id: "demo-jane-doe",
      name: "Jane Doe",
      email: "jane.doe@example.invalid",
      emailVerified: false,
      image: null,
      role: null,
      banned: true,
      banReason: null,
      banExpires: null,
      createdAt: date,
      lastSignedIn: null,
      organizations: [],
      projects: [],
    },
  ] as const;

export const adminUsersPreview = (locale: Locale) => {
  const baseUrl = `https://admin-users-${locale}.auth-preview.invalid`;
  registerAuthFixtureTransport(
    baseUrl,
    Object.assign(
      async (...[input, init]: Parameters<typeof globalThis.fetch>) => {
        const request = new Request(input, init);
        const url = new URL(request.url);
        if (
          url.origin === baseUrl &&
          request.method === "GET" &&
          url.pathname === "/api/auth/admin/users"
        ) {
          const search =
            url.searchParams.get("globalFilter")?.trim().toLowerCase() ?? "";
          const page = Number(url.searchParams.get("page") ?? 0);
          const pageSize = Number(url.searchParams.get("pageSize") ?? 100);
          const users = adminUsersPreviewRows(locale).filter((user) =>
            `${user.email} ${user.name}`.toLowerCase().includes(search),
          );
          return Response.json({
            data: users.slice(page * pageSize, (page + 1) * pageSize),
            meta: {
              page,
              pageSize,
              total: users.length,
              pageCount: Math.ceil(users.length / pageSize),
            },
          });
        }
        return Response.json(
          {
            message: m.component_docs_demo_blocked({}, { locale }),
          },
          { status: 400 },
        );
      },
      { preconnect: () => {} },
    ),
  );
  return { baseUrl, projectId: "demo", locale };
};
