import {
  ClientOnly,
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  stripSearchParams,
  useRouterState,
} from "@tanstack/react-router";
import type { AtomRegistry } from "effect/reactivity";
import { Suspense, useState } from "react";
import { ErrorMessage } from "@krak-stack/registry/effect-form";
import { KrakstackAuthProvider } from "@krak-stack/auth/auth-provider/react";
import { useAtomValue } from "@effect/atom-react";
import {
  ErrorComponent,
  type ErrorComponentProps,
} from "@krak-stack/registry/error-component";
import { Loading } from "@krak-stack/registry/loading";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider";
import { DEFAULT_PAGE_SIZE } from "@krak-stack/registry/query";
import { authBaseUrl } from "@/services/auth/client";
import { ApiClient } from "@/lib/api-client";
import { authAccessLabels } from "@/services/auth/access-labels";

import { ThemeProvider } from "@krak-stack/registry/theme-switcher";
import { m } from "../paraglide/messages.js";
import { getLocale, locales } from "../paraglide/runtime.js";
import appCss from "../styles.css?url";

const AppErrorComponent = (props: ErrorComponentProps) => (
  <ErrorComponent {...props} diagnostics={{ app: m.app_name() }} />
);

export const Route = createRootRouteWithContext<{
  registry: AtomRegistry.AtomRegistry;
}>()({
  search: {
    middlewares: [
      stripSearchParams<{ page?: number; pageSize?: number }>({
        page: 0,
        pageSize: DEFAULT_PAGE_SIZE,
      }),
    ],
  },
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: m.app_name(),
      },
      {
        name: "application-name",
        content: m.app_name(),
      },
      {
        name: "theme-color",
        content: "#6f5c51",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "icon",
        href: "/favicon.svg",
        type: "image/svg+xml",
      },
      {
        rel: "manifest",
        href: "/manifest.json",
      },
      {
        rel: "preconnect",
        href: "https://fonts.googleapis.com",
      },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&display=swap",
      },
    ],
  }),
  shellComponent: RootDocument,
  errorComponent: AppErrorComponent,
  component: RootContent,
});

function RootContent() {
  const [localeSyncFailed, setLocaleSyncFailed] = useState(false);
  const needsAuth = useRouterState({
    select: (state) =>
      state.matches.some(
        (match) =>
          match.routeId === "/_auth" ||
          match.routeId === "/admin" ||
          match.routeId === "/previews",
      ),
  });

  if (!needsAuth) return <Outlet />;

  const projectId = import.meta.env.VITE_KRAKSTACK_AUTH_PROJECT_ID;
  const loading = <Loading variant="centered" />;

  return (
    <ClientOnly fallback={loading}>
      <Suspense fallback={loading}>
        <KrakstackAuthProvider
          baseUrl={authBaseUrl}
          accessLabels={authAccessLabels()}
          onLocaleSyncError={() => setLocaleSyncFailed(true)}
          {...(projectId ? { projectId } : {})}
        >
          {localeSyncFailed ? (
            <ErrorMessage text={m.locale_save_error()} />
          ) : null}
          <Outlet />
        </KrakstackAuthProvider>
      </Suspense>
    </ClientOnly>
  );
}

function RootDocument({ children }: { children: React.ReactNode }) {
  // Keep the browser telemetry runtime mounted. Identity is no longer
  // client-managed; verified attribution belongs at server ingestion boundaries.
  useAtomValue(ApiClient.runtime);

  return (
    <html lang={getLocale()}>
      <head>
        <HeadContent />
      </head>
      <body>
        <KrakstackProvider locale={getLocale()} locales={locales}>
          <ThemeProvider>{children}</ThemeProvider>
        </KrakstackProvider>
        <Scripts />
      </body>
    </html>
  );
}
