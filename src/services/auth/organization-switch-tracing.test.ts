import { describe, expect, it } from "@effect/vitest";
import { context, trace } from "@opentelemetry/api";
import { InMemorySpanExporter, SimpleSpanProcessor } from "@opentelemetry/sdk-trace-base";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import { betterAuth } from "better-auth";
import { createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { organization } from "better-auth/plugins";
import { nativeSessionTracing } from "./native-session-tracing";

describe("native organization switch tracing", () => {
  it("attributes operation spans with resolved callers and confirmed switch targets", async () => {
    const exporter = new InMemorySpanExporter();
    const provider = new NodeTracerProvider({
      spanProcessors: [new SimpleSpanProcessor(exporter)],
    });
    provider.register();
    try {
      // Use Better Auth's ephemeral fixtures; this tests span attribution, not persistence.
      const baseURL = "http://localhost:3001";
      const auth = betterAuth({
        baseURL,
        secret: "test-only-secret-for-organization-switch-tracing",
        emailAndPassword: { enabled: true },
        hooks: {
          before: createAuthMiddleware(async (ctx) => {
            if (ctx.path === "/organization/list") await getSessionFromCtx(ctx);
          }),
        },
        plugins: [organization(), nativeSessionTracing()],
      });
      const email = "owner@example.test";
      const signup = await auth.api.signUpEmail({
        body: { email, name: "Owner", password: "test-only-password" },
        returnHeaders: true,
      });
      const headers = new Headers({
        cookie: signup.headers.getSetCookie()[0]!.split(";")[0]!,
      });
      const org = await auth.api.createOrganization({
        headers,
        body: { name: "Trace test", slug: "trace-test" },
      });
      if (!org) throw new Error("Organization fixture failed");
      const { adapter } = await auth.$context;
      const denied = await adapter.create({
        model: "organization",
        data: { name: "Other organization", slug: "other-org", createdAt: new Date() },
      });
      const switchTo = (
        body: { organizationId?: string; organizationSlug?: string },
        authenticated = true,
      ) => {
        const requestHeaders = new Headers({
          "content-type": "application/json",
          origin: baseURL,
        });
        if (authenticated) requestHeaders.set("cookie", headers.get("cookie")!);
        return auth.handler(
          new Request(`${baseURL}/api/auth/organization/set-active`, {
            method: "POST",
            headers: requestHeaders,
            body: JSON.stringify({ ...body, userId: "forged-id" }),
          }),
        );
      };
      exporter.reset();
      expect((await switchTo({ organizationId: org.id })).status).toBe(200);
      expect((await switchTo({ organizationSlug: org.slug })).status).toBe(200);
      expect((await switchTo({ organizationId: denied.id })).status).toBe(403);
      expect((await switchTo({ organizationSlug: denied.slug })).status).toBe(403);
      expect((await switchTo({ organizationId: "token-shaped-value" })).status).toBe(403);
      expect((await switchTo({ organizationId: org.id }, false)).status).toBe(401);

      const spans = exporter
        .getFinishedSpans()
        .filter((span) => span.name === "POST /organization/set-active");
      expect(spans).toHaveLength(6);
      for (const [span, target] of [
        [spans[0], org.id],
        [spans[1], org.id],
        [spans[2], denied.id],
        [spans[3], denied.id],
      ]) {
        expect(span).toMatchObject({
          attributes: {
            "user.id": signup.response.user.id,
            "app.actor.id": signup.response.user.id,
            "app.auth.method": "session",
            "app.auth.target_organization.id": target,
          },
        });
      }
      expect(spans[4]?.attributes).not.toHaveProperty(["app.auth.target_organization.id"]);
      expect(spans[5]?.attributes).not.toHaveProperty(["user.id"]);

      const list = (headers: Headers) =>
        auth.handler(new Request(`${baseURL}/api/auth/organization/list`, { headers }));
      expect((await list(headers)).status).toBe(200);
      expect((await list(new Headers({ "user.id": "forged-id" }))).status).toBe(401);
      const finished = exporter.getFinishedSpans();
      const listSpans = finished.filter((span) => span.name === "GET /organization/list");
      expect(listSpans).toHaveLength(2);
      expect(listSpans[0]?.attributes["user.id"]).toBe(signup.response.user.id);
      expect(listSpans[1]?.attributes).not.toHaveProperty(["user.id"]);
    } finally {
      await provider.shutdown();
      context.disable();
      trace.disable();
    }
  });
});
