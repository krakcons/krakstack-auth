---
slug: auth-provider
path: /docs/auth-provider
title: KrakstackAuthProvider
description: Share auth session state and project configuration in React and Effect UI HTML.
order: 100
locale: en
section: components
type: reference
---

# KrakstackAuthProvider

Wrap the routes that use the SDK with `KrakstackAuthProvider`. In React, `useAuth()` reads the provider’s Effect UI `model` and `send`, project configuration, and locale. Use `useSession()` to read the current session result with or without a provider. Effect UI HTML descendants read `AuthProviderState`; apply `provideAuth` to the hosting component.

The usage examples show a session-only setup (`loadConfig: false`) and a project setup that opts in to `loadOrganizations`. Sending `AuthProviderMessage.RefreshSession()` refreshes the session and enabled organization queries. It does not sign the user in or out.

See [React components and CSS](/docs/components) for Tailwind setup, locale syncing, and the provider hooks.
