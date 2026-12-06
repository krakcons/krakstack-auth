import { m } from "@/paraglide/messages";
import { registerAuthFixtureTransport } from "../auth-client-api.js";

export const organizationFormPreview = (locale: "en" | "fr", mode: "create" | "profile") => {
  const baseUrl = `https://organization-${mode}-${locale}.auth-preview.invalid`;
  const organization = {
    id: "preview-organization",
    name: m.component_docs_demo_organization({}, { locale }),
    slug: "preview-organization",
    createdAt: "2026-01-01T00:00:00.000Z",
  };
  registerAuthFixtureTransport(
    baseUrl,
    Object.assign(
      async (...args: Parameters<typeof globalThis.fetch>) => {
        const request = new Request(...args);
        const { origin, pathname } = new URL(request.url);
        if (origin !== baseUrl || request.method !== "POST") {
          return new Response(null, { status: 404 });
        }
        switch (pathname) {
          case "/api/auth/organization/create":
            return Response.json({ ...organization, ...(await request.json()) });
          case "/api/auth/organization/update": {
            const { data } = await request.json();
            return Response.json({ ...organization, ...data });
          }
          case "/api/auth/image/upload":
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
    createProps: { baseUrl, locale },
    profileProps: { baseUrl, locale, organization },
  };
};
