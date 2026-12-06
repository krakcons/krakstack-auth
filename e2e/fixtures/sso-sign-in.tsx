import { RegistryContext } from "@effect/atom-react";
import { SigninLive } from "@krak-stack/auth/signin/html";
import { Signin } from "@krak-stack/auth/signin/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { Effect, Layer } from "effect";
import { AtomRegistry } from "effect/reactivity";
import { BrowserHost } from "effect/ui/html";
import { Suspense } from "react";
import { createRoot } from "react-dom/client";
import { setLocale } from "@/paraglide/runtime";
import "../../src/styles.css";

await setLocale("en", { reload: false });
const search = new URLSearchParams(window.location.search);
const emailHint = search.get("login_hint");
const rootRoute = createRootRoute({ component: () => <Outlet /> });
const signInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sign-in",
  component: () => <Signin baseUrl="http://127.0.0.1:4179" />,
});
const completeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sso-complete",
  component: () => <p role="status">SSO redirect requested</p>,
});
const router = createRouter({
  routeTree: rootRoute.addChildren([signInRoute, completeRoute]),
  history: createMemoryHistory({
    initialEntries: [
      emailHint ? `/sign-in?${new URLSearchParams({ login_hint: emailHint })}` : "/sign-in",
    ],
  }),
});
const root = document.getElementById("root");
if (!root) throw new Error("Missing fixture root");
if (search.get("renderer") === "html") {
  Effect.runFork(
    Layer.launch(
      BrowserHost.mount(
        SigninLive,
        {
          baseUrl: window.location.origin,
          locale: "en",
          initialEmail: emailHint ?? undefined,
          methods: { emailPassword: true, emailOtp: true, google: true },
        },
        root,
      ),
    ),
  );
} else {
  createRoot(root).render(
    <RegistryContext.Provider value={AtomRegistry.make()}>
      <Suspense fallback={null}>
        <RouterProvider router={router} />
      </Suspense>
    </RegistryContext.Provider>,
  );
}
