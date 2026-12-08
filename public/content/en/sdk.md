---
slug: sdk
path: /docs/sdk
title: SDK and package exports
description: Choose the correct package entry point for browser components, server middleware, schemas, APIs, and project authorization.
icon: lucide:code-2
order: 30
locale: en
section: backend
type: reference
---

# SDK and package exports

`@krak-stack/auth` publishes distinct entry points for browser UI, Effect services, API contracts, schemas, and authorization. Import the narrowest entry point that matches the runtime boundary.

## Export map

| Entry point                      | Use                                                                                |
| -------------------------------- | ---------------------------------------------------------------------------------- |
| `@krak-stack/auth/<feature>/react` | Provider, auth forms, account and organization controls, and UI permission helpers |
| `@krak-stack/auth/oauth/authorization` | OAuth authorization query helper |
| `@krak-stack/auth/server`        | Proxying, `AuthMiddleware`, `AuthService`, `ActorRequired`, actors, and policies   |
| `@krak-stack/auth/access`        | Typed project access catalogs and policy construction                              |
| `@krak-stack/registry/access` | Actor context and policy helpers |
| `@krak-stack/registry/access/table/react` | Project permission table |
| `@krak-stack/auth/api`           | Combined Effect HttpApi contracts                                                  |
| `@krak-stack/auth/auth`          | Owned browser authentication HttpApi contract and schemas                          |
| `@krak-stack/auth/schema`        | Shared user, organization, session, project, and API-key schemas                   |
| `@krak-stack/auth/query`         | Query helpers for Effect Atom clients                                              |
| `@krak-stack/auth/admin`         | Administrative API contract                                                        |
| `@krak-stack/auth/extra`         | Browser-facing extra API contract                                                  |
| `@krak-stack/auth/tailwind.css`  | Tailwind source registration for component classes                                 |

Use `@krak-stack/auth/auth` when constructing an Effect `HttpApiClient` or `AtomHttpApi` client for the browser authentication endpoints. See [React components and CSS](/docs/components) for component imports and setup.

## Server configuration

`AuthClientConfig` resolves its base URL from an explicit option, then `KRAKSTACK_AUTH_URL`, then `VITE_KRAKSTACK_AUTH_URL`. Server code should prefer `KRAKSTACK_AUTH_URL`. It resolves the trusted credential from an explicit redacted value or `KRAKSTACK_AUTH_SERVICE_API_KEY`.

```ts
import { AuthClientConfig, AuthService } from "@krak-stack/auth/server";
import { Effect } from "effect";

const currentSession = Effect.gen(function* () {
  const auth = yield* AuthService;
  return yield* auth.getSession();
}).pipe(Effect.provide(AuthClientConfig.layer()));
```

Use [API middleware](/docs/middleware) for request-scoped session forwarding rather than manually constructing headers.

## Component distribution status

The React component bundle uses the peer dependencies declared by the package and Krakstack/shadcn UI primitives from `@krak-stack/registry`. Follow [React components and CSS](/docs/components). The server-only subpaths have a smaller and clearer integration boundary.

The generated HTTP operation reference is available at [API reference](/docs/api-reference).
