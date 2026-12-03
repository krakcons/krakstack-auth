import { describe, expect, it } from "@effect/vitest";
import { mockFetch } from "../../../test/fetch.js";
import { vi } from "vitest";
import { Effect } from "effect";
import { FetchHttpClient } from "effect/http";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  defaultStringifySearch,
  retainSearchParams,
} from "@tanstack/react-router";

import {
  authMethodSearch,
  getSigninSearch,
  getSocialRedirectTarget,
  getSocialSignInDestinations,
  resolveInitialAuthMethod,
} from "./react.js";
import { getRedirectTarget, navigateTarget } from "../auth-form-shared.js";
import { resetPasswordAndSignOut } from "../password-reset.js";
import { getOAuthAuthorizationQuery } from "../../oauth/authorization.js";
import {
  readAccountSwitch,
  readLoginHint,
  shouldSwitchAccount,
} from "../login-hint.js";

describe("sign-in navigation", () => {
  it("keeps updated search on the sign-in page but ignores the destination while it loads", () => {
    const signinPathname = "/fr/connexion";
    const searchStr = "?redirect=%2Ffr%2Fcourses%2Fintro&method=emailOtp";
    expect(
      getSigninSearch(signinPathname, {
        pathname: "/fr/connexion/",
        searchStr,
      }),
    ).toBe(searchStr);
    expect(
      getSigninSearch(signinPathname, {
        pathname: "/fr/courses/intro",
        searchStr: "",
      }),
    ).toBeUndefined();
    expect(
      getSigninSearch(signinPathname, {
        pathname: signinPathname,
        searchStr: "",
      }),
    ).toBe("");
  });
});

describe("login hints", () => {
  it("prefers the direct sign-in hint to a hint in the return path", () => {
    const target = "/admin?login_hint=old%40example.com&filter=open";
    expect(readAccountSwitch("?login_hint=new%40example.com", target)).toEqual({
      emailHint: "new@example.com",
      continueHref: "/admin?filter=open",
    });
    expect(readAccountSwitch("?login_hint=invalid", target)).toBeNull();
  });
  it("preserves the destination while removing account hints from the continue link", () => {
    expect(
      readAccountSwitch(
        "",
        "/admin?login_hint=OWNER%40example.com&filter=open#requests",
      ),
    ).toEqual({
      emailHint: "owner@example.com",
      continueHref: "/admin?filter=open#requests",
    });
    expect(
      readAccountSwitch("?login_hint=owner%40example.com", "/.//example.com"),
    ).toEqual({
      emailHint: "owner@example.com",
      continueHref: null,
    });
    expect(
      shouldSwitchAccount(
        { email: "OWNER@example.com", emailVerified: true },
        "owner@example.com",
      ),
    ).toBe(false);
    expect(
      shouldSwitchAccount(
        { email: "owner@example.com", emailVerified: false },
        "owner@example.com",
      ),
    ).toBe(true);
    expect(
      shouldSwitchAccount(
        { email: "other@example.com", emailVerified: true },
        "owner@example.com",
      ),
    ).toBe(true);
  });
  it("prefers login_hint, reads legacy links, and writes only login_hint", () => {
    const legacy = "?email=old%40example.com";
    const both = `${legacy}&login_hint=new%40example.com`;
    expect(readLoginHint(new URLSearchParams(legacy))).toBe("old@example.com");
    expect(readLoginHint(new URLSearchParams(both))).toBe("new@example.com");
    expect(authMethodSearch(legacy, "password")).toEqual({
      method: "password",
      login_hint: "old@example.com",
    });
    expect(authMethodSearch(both, "emailOtp", "")).toEqual({
      method: "emailOtp",
    });
  });
});

describe("signed OAuth sign-in continuation", () => {
  const canonicalQuery = (query: string) => {
    const params = new URLSearchParams(query);
    params.sort();
    return params.toString();
  };
  it("preserves repeated signed fields through email steps and method changes", () => {
    const signed = new URLSearchParams({
      client_id: "agent",
      state: "opaque",
      sig: "signature",
    });
    for (const name of ["client_id", "state", "resource", "ba_param"])
      signed.append("ba_param", name);
    signed.append("resource", "https://example.com/mcp");
    signed.append("resource", "https://example.com/other");
    let search = `?${signed}`;
    for (const method of ["password", "emailOtp", "password"] as const) {
      search = defaultStringifySearch(
        authMethodSearch(search, method, "user@example.com"),
      );
      const restored = new URLSearchParams(getOAuthAuthorizationQuery(search)!);
      expect(canonicalQuery(restored.toString())).toBe(
        canonicalQuery(signed.toString()),
      );
      for (const target of [
        getRedirectTarget(search),
        getSocialRedirectTarget(search, "/", "https://example.com"),
      ]) {
        expect(
          canonicalQuery(new URL(target, "https://example.com").search),
        ).toBe(canonicalQuery(signed.toString()));
      }
    }
  });
});

describe("password reset session cleanup", () => {
  it.effect("clears browser session cookies after resetting the password", () =>
    Effect.gen(function* () {
      const requests: Request[] = [];
      const capture: typeof fetch = mockFetch(async (input, init) => {
        requests.push(new Request(input, init));
        return Response.json({ status: true, success: true });
      });

      yield* resetPasswordAndSignOut({
        baseUrl: "https://auth.example.com",
        locale: () => "fr",
        newPassword: "new-password",
        token: "reset-token",
      }).pipe(Effect.provideService(FetchHttpClient.Fetch, capture));

      expect(requests.map((request) => new URL(request.url).pathname)).toEqual([
        "/api/auth/reset-password",
        "/api/auth/sign-out",
      ]);
      expect(
        requests.every((request) => request.credentials === "include"),
      ).toBe(true);
      expect(
        requests.every(
          (request) => request.headers.get("accept-language") === "fr",
        ),
      ).toBe(true);
    }),
  );

  it.effect("does not sign the user out when the reset is rejected", () =>
    Effect.gen(function* () {
      const requests: Request[] = [];
      const reject: typeof fetch = mockFetch(async (input, init) => {
        requests.push(new Request(input, init));
        return Response.json(
          { code: "INVALID_TOKEN", message: "Invalid token" },
          { status: 400 },
        );
      });

      const error = yield* resetPasswordAndSignOut({
        baseUrl: "https://auth.example.com",
        locale: () => "en",
        newPassword: "new-password",
        token: "expired-token",
      }).pipe(
        Effect.provideService(FetchHttpClient.Fetch, reject),
        Effect.flip,
      );

      expect(error._tag).toBe("AuthBadRequest");
      expect(requests.map((request) => new URL(request.url).pathname)).toEqual([
        "/api/auth/reset-password",
      ]);
    }),
  );
});

describe("auth return destinations", () => {
  it.each([
    "https://",
    "http://[",
    "javascript:alert(1)",
    "data:text/html,test",
    "https://user:password@consumer.example.com/",
  ])("falls back safely for an invalid callback %s", (target) => {
    const search = `?callbackURL=${encodeURIComponent(target)}`;
    expect(getRedirectTarget(search)).toBe("/");
    expect(
      getSocialRedirectTarget(search, "/en/", "http://localhost:3004"),
    ).toBe("http://localhost:3004/en/");
  });

  it("defaults consumer forms to home, with an explicit auth-app admin override", () => {
    expect(getRedirectTarget("")).toBe("/");
    expect(getRedirectTarget("", "/admin")).toBe("/admin");
    expect(getRedirectTarget("?redirect=%2Fprojects", "/admin")).toBe(
      "/projects",
    );
  });

  it.each(["en", "fr"])(
    "returns Google sign-in to the consumer's %s home, including its port",
    (locale) => {
      expect(
        getSocialRedirectTarget("", `/${locale}/`, "http://localhost:3004"),
      ).toBe(`http://localhost:3004/${locale}/`);
    },
  );

  it.each(["callbackURL", "redirect", "redirectTo", "returnTo"])(
    "preserves the explicit %s destination, including search and hash",
    (param) => {
      const target = "/en/projects?view=all#latest";
      expect(
        getSocialRedirectTarget(
          `?${param}=${encodeURIComponent(target)}`,
          "/en/",
          "http://localhost:3004",
        ),
      ).toBe(`http://localhost:3004${target}`);
    },
  );

  it("preserves an explicit absolute callback", () => {
    const target = "https://consumer.example.com/fr/?view=all#latest";
    expect(
      getSocialRedirectTarget(
        `?callbackURL=${encodeURIComponent(target)}`,
        "/admin",
        "https://auth.example.com",
      ),
    ).toBe(target);
  });

  it("continues signed OAuth authorization on the browser origin without repeating prompt=login", () => {
    const target = getSocialRedirectTarget(
      "?client_id=test&prompt=login+consent&sig=test",
      "/en/",
      "https://auth.example.com",
    );
    const url = new URL(target);
    expect(url.origin).toBe("https://auth.example.com");
    expect(url.pathname).toBe("/api/auth/oauth2/authorize");
    expect(url.searchParams.get("prompt")).toBe("consent");
    expect(url.searchParams.get("sig")).toBe("test");
  });
});

describe("Google sign-in destinations at click time", () => {
  const makeRouter = (initialEntry: string, locale?: () => string) => {
    const root = createRootRoute();
    return createRouter({
      routeTree: root.addChildren([
        createRoute({ getParentRoute: () => root, path: "/" }),
        createRoute({ getParentRoute: () => root, path: "/sign-in" }),
        createRoute({ getParentRoute: () => root, path: "/admin" }),
      ]),
      history: createMemoryHistory({ initialEntries: [initialEntry] }),
      origin: "http://localhost:3004",
      rewrite: {
        input: ({ url }) => {
          const result = new URL(url);
          if (locale) {
            result.pathname = result.pathname.replace(/^\/(en|fr)(?=\/|$)/, "");
          }
          return result;
        },
        output: ({ url }) => {
          const result = new URL(url);
          if (locale) result.pathname = `/${locale()}${result.pathname}`;
          return result;
        },
      },
    });
  };

  it("supports unprefixed routes and preserves the actual error return URL", async () => {
    const search = "?projectId=test&returnTo=%2Fprojects&error=state_mismatch";
    const router = makeRouter(`/sign-in${search}`);
    await router.load();
    const result = getSocialSignInDestinations(
      router,
      undefined,
      `http://localhost:3004/sign-in${search}`,
    );
    expect(result.callbackURL).toBe("http://localhost:3004/projects");
    expect(result.errorCallbackURL).toBe(
      "http://localhost:3004/sign-in?projectId=test&returnTo=%2Fprojects",
    );
    const homeRouter = makeRouter("/sign-in");
    await homeRouter.load();
    expect(
      getSocialSignInDestinations(
        homeRouter,
        undefined,
        "http://localhost:3004/sign-in",
      ).callbackURL,
    ).toBe("http://localhost:3004/");
  });

  it("uses the current router locale after a change without recreating the router", async () => {
    let locale = "en";
    const router = makeRouter("/en/sign-in?projectId=test", () => locale);
    await router.load();
    expect(
      getSocialSignInDestinations(
        router,
        undefined,
        "http://localhost:3004/en/sign-in?projectId=test",
      ).callbackURL,
    ).toBe("http://localhost:3004/en/");
    locale = "fr";
    const result = getSocialSignInDestinations(
      router,
      undefined,
      "http://localhost:3004/fr/sign-in?projectId=test",
    );
    expect(result.callbackURL).toBe("http://localhost:3004/fr/");
    expect(result.errorCallbackURL).toBe(
      "http://localhost:3004/fr/sign-in?projectId=test",
    );
  });

  it("applies router rewrites to the auth application's explicit admin default", async () => {
    const router = makeRouter("/fr/sign-in", () => "fr");
    await router.load();
    expect(
      getSocialSignInDestinations(
        router,
        "/admin",
        "http://localhost:3004/fr/sign-in",
      ).callbackURL,
    ).toBe("http://localhost:3004/fr/admin");
  });

  it("preserves search and hash on a router-localized default destination", async () => {
    const router = makeRouter("/fr/sign-in", () => "fr");
    await router.load();
    expect(
      getSocialSignInDestinations(
        router,
        "/admin?view=all#latest",
        "http://localhost:3004/fr/sign-in",
      ).callbackURL,
    ).toBe("http://localhost:3004/fr/admin?view=all#latest");
  });

  it("recovers from malformed callbacks and defaults without breaking URL construction", async () => {
    const router = makeRouter("/sign-in?callbackURL=https%3A%2F%2F");
    await router.load();
    expect(
      getSocialSignInDestinations(
        router,
        "https://",
        "http://localhost:3004/sign-in?callbackURL=https%3A%2F%2F",
      ).callbackURL,
    ).toBe("http://localhost:3004/");
  });
});

describe("navigateTarget", () => {
  it.each([
    "/api/auth/oauth2/authorize?sig=test&locale=en",
    "https://auth.example.com/oauth/authorize?state=test",
    "http://localhost/api/auth/oauth2/authorize?sig=test",
  ])("uses document navigation for %s", async (target) => {
    const history = createMemoryHistory({ initialEntries: ["/sign-in"] });
    const router = createRouter({
      routeTree: createRootRoute(),
      history,
      origin: "http://localhost",
    });
    const location = { href: "http://localhost/sign-in" };
    vi.stubGlobal("window", { location });
    try {
      await navigateTarget(target, router.navigate);
      expect(location.href).toBe(target);
      expect(history.location.href).toBe("/sign-in");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it.each([
    ["/admin/assets?locale=en", "/en/admin/assets?locale=en"],
    ["/admin/assets?locale=fr#library", "/en/admin/assets?locale=fr#library"],
    ["/admin/assets", "/en/admin/assets?locale=en"],
  ])("preserves the return URL %s after sign-in", async (target, expected) => {
    vi.stubGlobal("window", {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      origin: "http://localhost",
    });
    const root = createRootRoute({
      search: { middlewares: [retainSearchParams(["locale"])] },
    });
    const history = createMemoryHistory({
      initialEntries: [
        `/en/sign-in?redirect=${encodeURIComponent(target)}&locale=en`,
      ],
    });
    const router = createRouter({
      routeTree: root.addChildren([
        createRoute({ getParentRoute: () => root, path: "/sign-in" }),
        createRoute({ getParentRoute: () => root, path: "/admin/assets" }),
      ]),
      history,
      isServer: false,
      rewrite: {
        input: ({ url }) => {
          const result = new URL(url);
          result.pathname = result.pathname.replace(/^\/en(?=\/|$)/, "");
          return result;
        },
        output: ({ url }) => {
          const result = new URL(url);
          result.pathname = `/en${result.pathname}`;
          return result;
        },
      },
    });
    try {
      await router.load();

      await navigateTarget(target, router.navigate);

      expect(history.location.href).toBe(expected);
      expect(router.state.location.pathname).toBe("/admin/assets");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("resolveInitialAuthMethod", () => {
  it("restores password from the email login method", () => {
    expect(
      resolveInitialAuthMethod({
        requestedMethod: null,
        lastLoginMethod: "email",
        emailPassword: true,
        emailOtp: true,
      }),
    ).toBe("password");
  });

  it("restores the email OTP login method", () => {
    expect(
      resolveInitialAuthMethod({
        requestedMethod: null,
        lastLoginMethod: "email-otp",
        emailPassword: true,
        emailOtp: true,
      }),
    ).toBe("emailOtp");
  });

  it("prefers an available method requested in the URL", () => {
    expect(
      resolveInitialAuthMethod({
        requestedMethod: "emailOtp",
        lastLoginMethod: "email",
        emailPassword: true,
        emailOtp: true,
      }),
    ).toBe("emailOtp");
  });

  it("falls back when the remembered method is disabled", () => {
    expect(
      resolveInitialAuthMethod({
        requestedMethod: null,
        lastLoginMethod: "email",
        emailPassword: false,
        emailOtp: true,
      }),
    ).toBe("emailOtp");
  });
});
