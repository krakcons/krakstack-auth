import { m } from "@/paraglide/messages";
import { previewOrganizationId } from "../auth-preview-data.fixture.js";
import { registerAuthFixtureTransport } from "../auth-client-api.js";

export const organizationFormPreview = (locale: "en" | "fr") => {
  const baseUrl = `https://organization-form-${locale}.auth-preview.invalid`;
  const organization = {
    id: previewOrganizationId,
    name: m.component_docs_demo_organization({}, { locale }),
    slug: previewOrganizationId,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
  registerAuthFixtureTransport(
    baseUrl,
    Object.assign(
      async (...[input, init]: Parameters<typeof globalThis.fetch>) => {
        const request = new Request(input, init);
        if (new URL(request.url).origin !== baseUrl) return new Response(null, { status: 403 });
        switch (`${request.method} ${new URL(request.url).pathname}`) {
          case "GET /api/auth/admin/organizations":
            return Response.json({
              data: [organization],
              meta: { page: 0, pageSize: 100, total: 1, pageCount: 1 },
            });
          case "POST /api/auth/admin/organizations":
            return Response.json({
              ...organization,
              ...(await request.json()),
              id: "preview-new-organization",
            });
          case "POST /api/auth/image/upload":
            return Response.json({ url: "logos/preview.png" });
          default:
            return new Response(null, { status: 404 });
        }
      },
      { preconnect: () => {} },
    ),
  );
  return {
    open: m.component_docs_demo_open_form({}, { locale }),
    props: { baseUrl, locale },
  };
};
