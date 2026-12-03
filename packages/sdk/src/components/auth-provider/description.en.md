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

Wrap the routes that use the SDK with `KrakstackAuthProvider`. In React, `useKrakstackAuth()` exposes the shared Effect UI `model` and `send`, plus the current session result, project configuration, and locale. Effect UI HTML descendants read `AuthProviderState`; apply `provideAuth` to the hosting component.

See [React components and CSS](/docs/components) for Tailwind setup, locale syncing, and the provider hooks.
