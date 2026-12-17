import { Effect, FileSystem, Layer, Path, Redacted, Schema, Stream } from "effect";
import {
  context as openTelemetryContext,
  propagation,
} from "@opentelemetry/api";
import { CredentialsFromEnv } from "@distilled.cloud/cloudflare";
import * as S3 from "@distilled.cloud/s3";
import {
  AuthService,
  AuthMiddleware,
  authProxyKeyHeader,
  type AuthSession,
} from "@krak-stack/auth/server";
import {
  healthHandler,
  HealthService,
} from "@krak-stack/registry/service-health";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import {
  Etag,
  Headers,
  HttpPlatform,
  HttpRouter,
  HttpServerRequest,
  HttpServerResponse,
} from "effect/http";
import { HttpApiBuilder, HttpApiError, OpenApi } from "effect/http-api";
import {
  Session as InternalSession,
  User as InternalUser,
} from "@krak-stack/auth/schema";

import { AdminApi, FrontendApi } from "@/api";
import { LocaleMiddlewareLive } from "@/lib/localization";
import { AuthDocsApi } from "@/api.docs";
import { Docs } from "@krak-stack/registry/docs";
import { docsServiceLayer } from "@/lib/docs.server";
import { corsMiddleware } from "@/lib/cors";
import { adminApiHandler } from "@/services/admin/api.builder";
import { auditHandler } from "@/services/audit/api.builder";
import { authApiHandler } from "@/services/auth/api.builder";
import { BetterAuthRequest } from "@/services/auth/better-auth-request";
import { handleProjectOAuth } from "@/services/auth/project-oauth";
import {
  adminAuthMiddlewareLayer,
  serviceApiKeyMiddlewareLayer,
} from "@/services/auth/middleware.server";
import { BackendAuth } from "@/services/backend-auth";
import { backendAuthApiHandler } from "@/services/backend-auth/api.builder";
import { BackendAuthApi } from "@/services/backend-auth/api.group";
import { disposeDatabase, sqlLayer } from "@/services/database";
import { nativeAuditRuntime } from "@/services/audit/layer.server";
import { SqlClient } from "effect/sql";
import { Domains } from "@/services/domains";
import { OAuthClients } from "@/services/oauth";
import {
  adminOAuthClientsApiHandler,
  publicOAuthClientsApiHandler,
} from "@/services/oauth/api.builder";
import { HttpApiOtlp } from "@krak-stack/registry/opentelemetry/api";
import { Events } from "@krak-stack/registry/events";
import { Organizations } from "@/services/organizations";
import { Projects } from "@/services/projects";
import { ProjectMcpService } from "@/services/project-mcp";
import { projectMcpHandler } from "@/services/project-mcp/api.builder";
import { AccountDeletions } from "@/services/account-deletion";
import { accountDeletionEventsLayer } from "@/services/account-deletion/subscriber";
import { accountDeletionRuntime } from "@/services/account-deletion/runtime.server";
import { projectWebhooksHandler } from "@/services/webhooks/api.builder";
import {
  adminProjectsApiHandler,
  publicProjectsApiHandler,
} from "@/services/projects/api.builder";
import { s3Bucket, s3Layer } from "@/services/s3/config";

const fileSystemLayer = FileSystem.layerNoop({});
const httpPlatformLayer = HttpPlatform.layer.pipe(
  Layer.provide(fileSystemLayer),
);

const platformLayer = Layer.mergeAll(
  Path.layer,
  fileSystemLayer,
  Etag.layerWeak,
  httpPlatformLayer,
);

const CloudflareLive = Layer.mergeAll(
  FetchHttpClient.layer,
  CredentialsFromEnv,
);

const organizationImpersonationAllowedAuthPaths = [
  { method: "GET", path: "/api/auth/get-session" },
  { method: "GET", path: "/api/auth/project-config" },
  { method: "POST", path: "/api/auth/verify-api-key" },
  { method: "POST", path: "/api/auth/admin/stop-impersonating" },
  { method: "GET", path: "/api/auth/ok" },
  { method: "POST", path: "/api/auth/sign-out" },
] as const;
const getLocalAuthSession = Effect.gen(function* () {
  const betterAuth = yield* BetterAuthRequest;
  return yield* Effect.tryPromise({
    try: () => betterAuth.api.getSession({ headers: betterAuth.headers }),
    catch: () => new HttpApiError.Unauthorized({}),
  }).pipe(
    Effect.flatMap(
      Schema.decodeUnknownEffect(
        Schema.NullOr(
          Schema.Struct({
            session: InternalSession,
            user: InternalUser,
          }),
        ),
      ),
    ),
    Effect.mapError(() => new HttpApiError.Unauthorized({})),
    Effect.map((session): AuthSession | null =>
      session
        ? {
            ...session,
            isSuperAdminImpersonation: false,
            authMethod: { type: "cookie" },
          }
        : null,
    ),
  );
});

const localAuthServiceLayer = Layer.effect(
  AuthService,
  Effect.gen(function* () {
    const request = yield* HttpServerRequest.HttpServerRequest;
    const authService = yield* AuthService;
    const betterAuth = yield* BetterAuthRequest.pipe(
      Effect.provide(BetterAuthRequest.make(request)),
    );

    return {
      ...authService,
      getSession: () =>
        getLocalAuthSession.pipe(
          Effect.provideService(BetterAuthRequest, betterAuth),
        ),
    };
  }),
).pipe(
  Layer.provide(
    AuthService.layer({ apiKey: Redacted.make("local-session-lookup") }),
  ),
);
const runAuthHandler = Effect.gen(function* () {
  const authRequest = yield* BetterAuthRequest;
  const parentContext = propagation.extract(
    openTelemetryContext.active(),
    Object.fromEntries(authRequest.headers),
  );
  return yield* Effect.tryPromise({
    try: () =>
      openTelemetryContext.with(parentContext, async () =>
        (await handleProjectOAuth(authRequest.request, authRequest.auth)) ??
        authRequest.handler(authRequest.request),
      ),
    catch: () => new HttpApiError.InternalServerError({}),
  });
});

const authHandlerEffect = Effect.gen(function* () {
  const request = yield* HttpServerRequest.HttpServerRequest;
  const pathname = new URL(request.url, "http://localhost").pathname;
  const allowsOrganizationImpersonation =
    organizationImpersonationAllowedAuthPaths.some(
      (route) => route.method === request.method && route.path === pathname,
    );

  // Authenticate the proxy once. The guard and the handler use the same
  // restored request, so they don't both consume quota and lock the key row.
  return yield* Effect.gen(function* () {
    if (!allowsOrganizationImpersonation) {
      const session = yield* getLocalAuthSession.pipe(
        Effect.catchTag("Unauthorized", () => Effect.succeed(null)),
      );
      if (session?.session.impersonatedByOrganizationId) {
        return HttpServerResponse.empty({ status: 403 });
      }
    }

    return HttpServerResponse.fromWeb(yield* runAuthHandler);
  }).pipe(Effect.provide(BetterAuthRequest.make(request)));
}).pipe(
  Effect.catchTag("Unauthorized", () =>
    Effect.succeed(
      HttpServerResponse.jsonUnsafe({ error: "Unauthorized" }, { status: 401 }),
    ),
  ),
  Effect.catch((error) =>
    Effect.sync(() => {
      console.error("[HTTP] auth handler failed:", error);
      return HttpServerResponse.jsonUnsafe(
        { error: "Internal server error" },
        { status: 500 },
      );
    }),
  ),
);

const logoContentType = (path: string) => {
  if (path.endsWith(".svg")) return "image/svg+xml";
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".webp")) return "image/webp";
  if (path.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
};

const logoAssetHandlerEffect = Effect.gen(function* () {
  const serverRequest = yield* HttpServerRequest.HttpServerRequest;
  const request = yield* HttpServerRequest.toWeb(serverRequest);
  const pathname = new URL(request.url).pathname;
  const prefix = pathname.startsWith("/api/auth/assets/")
    ? "/api/auth/assets/"
    : "/api/assets/";
  const path = decodeURIComponent(pathname.slice(prefix.length));

  if (!path.startsWith("logos/") || path.includes("..")) {
    return HttpServerResponse.jsonUnsafe({}, { status: 404 });
  }

  const bucket = yield* s3Bucket;
  const { Body } = yield* S3.getObject({ Bucket: bucket, Key: path });

  return HttpServerResponse.stream(Body ?? Stream.empty, {
    headers: {
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Type": logoContentType(path),
    },
  });
});

const authRoutesLayer = HttpRouter.add(
  "*",
  "/api/auth/*",
  authHandlerEffect,
);
const logoAssetRoutesLayer = HttpRouter.add(
  "GET",
  "/api/assets/*",
  logoAssetHandlerEffect,
);
const authLogoAssetRoutesLayer = HttpRouter.add(
  "GET",
  "/api/auth/assets/*",
  logoAssetHandlerEffect,
);

const scalarDocsConfig = {
  theme: "default",
  sources: [
    {
      title: "Auth API",
      slug: "auth-api",
      url: "/api/auth-openapi.json",
    },
    {
      title: "Better Auth",
      slug: "better-auth",
      url: "/api/auth/open-api/generate-schema",
    },
    {
      title: "Trusted Backend API",
      slug: "backend-api",
      url: "/api/backend-openapi.json",
    },
  ],
};

const docsHtml = `<!doctype html>
<html lang="en">
  <head>
    <title>KrakStack Auth API Docs</title>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="Generated OpenAPI reference for Krakstack Auth, Better Auth, and trusted backend endpoints." />
  </head>
  <body>
    <div id="app"></div>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.63.0"></script>
    <script>
      Scalar.createApiReference('#app', ${JSON.stringify(scalarDocsConfig)})
    </script>
  </body>
</html>`;

const docsLayer = HttpRouter.add(
  "GET",
  "/api/docs",
  Effect.succeed(HttpServerResponse.html(docsHtml)),
);

const authDocsOpenApiLayer = HttpRouter.add(
  "GET",
  "/api/auth-openapi.json",
  Effect.succeed(HttpServerResponse.jsonUnsafe(OpenApi.fromApi(AuthDocsApi))),
);

const frontendHealthHandler = HttpApiBuilder.group(
  FrontendApi,
  "health",
  healthHandler,
);

const healthServiceLayer = HealthService.layerWith({
  checks: {
    ready: [
      {
        name: "database",
        check: Effect.gen(function* () {
          const sql = yield* SqlClient.SqlClient;
          yield* sql`SELECT 1`;
          return HealthService.up();
        }).pipe(Effect.timeout("2 seconds")),
      },
    ],
  },
});

const apiLayer = Layer.mergeAll(
  HttpApiBuilder.layer(AdminApi).pipe(
    Layer.provide(adminApiHandler),
    Layer.provide(auditHandler),
    Layer.provide(adminOAuthClientsApiHandler),
    Layer.provide(adminProjectsApiHandler),
    Layer.provide(projectWebhooksHandler),
    Layer.provide(projectMcpHandler),
    Layer.provide(adminAuthMiddlewareLayer),
  ),
  HttpApiBuilder.layer(FrontendApi).pipe(
    Layer.provide(authApiHandler),
    Layer.provide(publicOAuthClientsApiHandler),
    Layer.provide(publicProjectsApiHandler),
    Layer.provide(frontendHealthHandler),
    Layer.provide(HttpApiBuilder.group(FrontendApi, "docs", Docs.apiHandlers).pipe(
      Layer.provide(docsServiceLayer),
    )),
    Layer.provide(LocaleMiddlewareLive),
  ),
  HttpApiBuilder.layer(BackendAuthApi, {
    openapiPath: "/api/backend-openapi.json",
  }).pipe(
    Layer.provide(backendAuthApiHandler),
    Layer.provide(serviceApiKeyMiddlewareLayer),
  ),
  docsLayer,
  authDocsOpenApiLayer,
  logoAssetRoutesLayer,
  authLogoAssetRoutesLayer,
  authRoutesLayer,
).pipe(Layer.provide(platformLayer));

const appServicesLayer = Layer.mergeAll(
  ProjectMcpService.layer,
  OAuthClients.layer,
  BackendAuth.layer,
  Domains.layer,
  Organizations.layer,
  Projects.layer,
  AccountDeletions.layer,
  s3Layer,
  healthServiceLayer,
  CloudflareLive,
).pipe(Layer.provideMerge(sqlLayer));

const apiApplicationLayer = Layer.mergeAll(
  apiLayer.pipe(Layer.provide(appServicesLayer)),
  Layer.succeed(Headers.CurrentRedactedNames, [
    "authorization",
    "cookie",
    "set-cookie",
    "x-api-key",
    authProxyKeyHeader,
  ]),
).pipe(
  Layer.provideMerge(
    HttpApiOtlp.layer.pipe(
      Layer.provide(
        AuthMiddleware.routerLayer({
          paths: ["/api/diagnostics/events"],
          authLayer: localAuthServiceLayer,
        }),
      ),
      Layer.provide(Events.ingestionLayer),
      Layer.provideMerge(accountDeletionEventsLayer),
    ),
  ),
);
const apiWebHandler = HttpRouter.toWebHandler<
  Layer.Success<typeof apiApplicationLayer>,
  Layer.Error<typeof apiApplicationLayer>,
  Layer.Services<typeof apiApplicationLayer>,
  never,
  never
>(apiApplicationLayer, { memoMap: accountDeletionRuntime.memoMap });

export const apiHandler = corsMiddleware((request) =>
  apiWebHandler.handler(request),
);

export const initializeApi = () =>
  accountDeletionRuntime.runPromise(Effect.void);
export const disposeApi = async () => {
  await apiWebHandler.dispose();
  await accountDeletionRuntime.dispose();
  await nativeAuditRuntime.dispose();
  await disposeDatabase();
};

if (import.meta.hot) import.meta.hot.dispose(() => apiWebHandler.dispose());
