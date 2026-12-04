import { RegistryContext } from "@effect/atom-react";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider";
import {
  ClientOnly,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  Outlet,
} from "@tanstack/react-router";
import { AtomRegistry } from "effect/reactivity";
import { Suspense, useState, type ReactNode } from "react";
import { registerAuthFixtureTransport } from "./auth-client-api.js";
import { AuthProviderView } from "./auth-provider/view.js";
import { m } from "@/paraglide/messages";
import {
  previewEmail,
  previewOrganizationId,
  previewProjectConfig,
} from "./auth-preview-data.fixture.js";

export { previewEmail };

type Locale = "en" | "fr";
export type AuthPreviewProps = { locale: Locale };
export { previewOrganizationId };
const date = "2026-01-01T00:00:00.000Z";
const skipCookie = () => {};

const fixtureBaseUrl = (
  locale: Locale,
  signedIn: boolean,
  allowSignOut: boolean,
  google: boolean,
) =>
  `https://${signedIn ? "account" : "guest"}-${locale}${allowSignOut ? "-switch" : ""}${google ? "-google" : ""}.auth-preview.invalid`;

const preferences = (locale: Locale, google = false) =>
  previewProjectConfig(m.component_docs_demo_project({}, { locale }), google);

export const previewOrganization = (locale: Locale) => ({
  id: previewOrganizationId,
  slug: previewOrganizationId,
  name: m.component_docs_demo_organization({}, { locale }),
  createdAt: date,
  logo: null,
  metadata: null,
  parentId: null,
  memberCount: 2,
});

const mockAuth = (
  locale: Locale,
  signedIn: boolean,
  allowSignOut: boolean,
  google: boolean,
): typeof globalThis.fetch =>
  Object.assign(
    async (...[input, init]: Parameters<typeof globalThis.fetch>) => {
      const request = new Request(input, init);
      const { origin, pathname, searchParams } = new URL(request.url);
      if (origin !== fixtureBaseUrl(locale, signedIn, allowSignOut, google))
        return new Response(null, { status: 403 });
      const user = {
        id: "demo-john-doe",
        name: "John Doe",
        email: previewEmail,
        emailVerified: true,
        locale,
        image: null,
        role: "admin",
        banned: false,
        createdAt: date,
        updatedAt: date,
      };
      const organization = previewOrganization(locale);
      const fullOrganization = {
        ...organization,
        invitations: [],
        members: [
          {
            id: "demo-member",
            organizationId: organization.id,
            userId: user.id,
            role: "owner",
            createdAt: date,
            user,
          },
          {
            id: "demo-colleague",
            organizationId: organization.id,
            userId: "demo-jane-doe",
            createdAt: date,
            role: "member",
            user: {
              ...user,
              id: "demo-jane-doe",
              name: "Jane Doe",
              email: "jane.doe@example.invalid",
              role: "user",
            },
          },
        ],
      };
      const page = (data: ReadonlyArray<unknown>) => ({
        data,
        meta: { page: 0, pageSize: 100, total: data.length, pageCount: 1 },
      });
      switch (`${request.method} ${pathname}`) {
        case "GET /api/auth/project-config":
          return Response.json(preferences(locale, google));
        case "GET /api/auth/get-session":
          return Response.json(
            signedIn
              ? {
                  user,
                  session: {
                    id: "demo-session",
                    userId: user.id,
                    token: "demo-only",
                    activeOrganizationId: organization.id,
                    createdAt: date,
                    updatedAt: date,
                    expiresAt: "2099-01-01T00:00:00.000Z",
                  },
                }
              : null,
          );
        case "GET /api/auth/organization/list":
          return Response.json([organization]);
        case "GET /api/auth/organization/get-full-organization":
          return Response.json(fullOrganization);
        case "POST /api/auth/organization/set-active":
          return Response.json(organization);
        case "GET /api/auth/organization/list-members":
          return Response.json({
            members: fullOrganization.members,
            total: fullOrganization.members.length,
          });
        case "GET /api/auth/associated-projects": {
          const organizationId = searchParams.get("organizationId");
          if (
            !signedIn ||
            (organizationId !== null && organizationId !== organization.id)
          )
            return Response.json([]);
          const project = preferences(locale, google);
          return Response.json([
            { id: project.projectKey, name: project.name },
            organizationId
              ? {
                  id: "demo-support",
                  name: m.component_docs_demo_support_project({}, { locale }),
                }
              : {
                  id: "demo-portfolio",
                  name: m.component_docs_demo_portfolio_project({}, { locale }),
                },
          ]);
        }
        case "GET /api/auth/organization/list-user-invitations":
        case "GET /api/auth/organization/list-invitations":
        case "GET /api/auth/list-accounts":
          return Response.json([]);
        case "GET /api/auth/api-key/list":
          return Response.json({ apiKeys: [], total: 0 });
        case "GET /api/auth/organization/sso":
          return Response.json(null);
        case "GET /api/auth/admin/organizations":
          return Response.json(page([organization]));
        case "GET /api/auth/admin/users":
          return Response.json(
            page([
              {
                ...user,
                lastSignedIn: date,
                banReason: null,
                banExpires: null,
                organizations: [organization],
                projects: [],
              },
            ]),
          );
        case "GET /api/auth/oauth2/public-client":
          return Response.json({
            client_id: "demo-client",
            client_name: preferences(locale).name,
            redirect_uris: [],
          });
        case "POST /api/auth/email-otp/send-verification-otp":
          return Response.json({ success: true });
        case "POST /api/auth/sign-out":
          if (allowSignOut) return Response.json({ success: true });
          return Response.json(
            { message: m.component_docs_demo_blocked({}, { locale }) },
            { status: 400 },
          );
        case "POST /api/auth/request-password-reset":
          return Response.json({ status: true, message: "Demo" });
        default:
          return Response.json(
            { message: m.component_docs_demo_blocked({}, { locale }) },
            { status: 400 },
          );
      }
    },
    { preconnect: () => {} },
  );

type SandboxProps = AuthPreviewProps & {
  signedIn?: boolean;
  allowSignOut?: boolean;
  google?: boolean;
  path?: string;
  children: ReactNode;
};

export const registerAuthPreview = (
  locale: Locale,
  signedIn = false,
  allowSignOut = false,
  google = false,
) => {
  const baseUrl = fixtureBaseUrl(locale, signedIn, allowSignOut, google);
  registerAuthFixtureTransport(
    baseUrl,
    mockAuth(locale, signedIn, allowSignOut, google),
  );
  return baseUrl;
};

export const AuthPreview = (props: SandboxProps) => (
  <ClientOnly
    fallback={
      <p role="status">
        {m.component_docs_loading({}, { locale: props.locale })}
      </p>
    }
  >
    <AuthPreviewSandbox {...props} />
  </ClientOnly>
);

const AuthPreviewSandbox = ({
  locale,
  signedIn = false,
  allowSignOut = false,
  google = false,
  path = "/demo",
  children,
}: SandboxProps) => {
  const [registry] = useState(() => AtomRegistry.make());
  const [router] = useState(() => {
    const url = registerAuthPreview(locale, signedIn, allowSignOut, google);
    const root = createRootRoute({
      component: () => (
        <AuthProviderView
          baseUrl={url}
          projectId="demo"
          publishProjectContext={skipCookie}
        >
          <Outlet />
        </AuthProviderView>
      ),
    });
    const route = createRoute({
      getParentRoute: () => root,
      path: "$",
      component: () => children,
    });
    return createRouter({
      routeTree: root.addChildren([route]),
      history: createMemoryHistory({ initialEntries: [path] }),
      defaultNotFoundComponent: () => null,
    });
  });
  return (
    <RegistryContext.Provider value={registry}>
      <KrakstackProvider locale={locale} locales={["en", "fr"]}>
        <Suspense
          fallback={
            <p role="status">{m.component_docs_loading({}, { locale })}</p>
          }
        >
          <RouterProvider router={router} />
        </Suspense>
      </KrakstackProvider>
      <p className="text-muted-foreground mt-3 text-xs">
        {m.component_docs_demo_note({}, { locale })}
      </p>
    </RegistryContext.Provider>
  );
};
