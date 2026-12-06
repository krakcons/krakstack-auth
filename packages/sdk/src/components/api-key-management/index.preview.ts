import { registerAuthFixtureTransport } from "../auth-client-api.js";
import type { ApiKeyPanelProps } from "./schema.js";

export const apiKeyPreview = (locale: "en" | "fr", example: string): ApiKeyPanelProps => {
  const baseUrl = `https://api-key-${example}-${locale}.auth-preview.invalid`;
  const date = "2026-01-01T00:00:00.000Z";
  const key = {
    id: "preview-key",
    name: "Demo",
    referenceId: "preview-user",
    configId: "user",
    start: "demo_",
    prefix: "demo_",
    refillAmount: null,
    refillInterval: null,
    lastRefillAt: null,
    enabled: true,
    rateLimitEnabled: true,
    rateLimitTimeWindow: 60_000,
    rateLimitMax: 100,
    requestCount: 0,
    remaining: 100,
    lastRequest: null,
    expiresAt: null,
    createdAt: date,
    updatedAt: date,
    permissions: { demo: ["project:read"] },
    metadata: { allowedOrigins: ["https://demo.example.invalid"] },
  };
  let keys = [key];
  registerAuthFixtureTransport(baseUrl, Object.assign(
    async (...args: Parameters<typeof globalThis.fetch>) => {
      const request = new Request(...args);
      const { origin, pathname } = new URL(request.url);
      if (origin !== baseUrl) return new Response(null, { status: 404 });
      switch (`${request.method} ${pathname}`) {
        case "GET /api/auth/api-key/list":
          return Response.json({ apiKeys: keys, total: keys.length });
        case "POST /api/auth/create-api-key": {
          const { name } = await request.json();
          const created = { ...key, id: `preview-key-${keys.length + 1}`, name };
          keys = [...keys, created];
          return Response.json({ id: created.id, key: "demo_preview_only" });
        }
        case "POST /api/auth/api-key/delete": {
          const { keyId } = await request.json();
          keys = keys.filter(({ id }) => id !== keyId);
          return Response.json({ success: true });
        }
        default:
          if (request.method === "PATCH" && pathname.startsWith("/api/auth/api-key/")) {
            const { name, enabled, permissions, referrers } = await request.json();
            const id = pathname.split("/").at(-1);
            keys = keys.map((row) => row.id === id
              ? { ...row, name, enabled, permissions, metadata: { allowedOrigins: referrers } }
              : row);
            return Response.json({ ok: true });
          }
          return new Response(null, { status: 404 });
      }
    },
    { preconnect: () => {} },
  ));
  return { baseUrl, locale, scope: "user", ownerId: key.referenceId, permissions: key.permissions };
};
