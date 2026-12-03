---
slug: auth-required
path: /docs/auth-required
title: KrakstackAuthRequired
description: Wait for auth project configuration before rendering a route.
order: 101
locale: en
section: components
type: reference
---

# KrakstackAuthRequired

Use this boundary inside [KrakstackAuthProvider](/docs/auth-provider). It shows `fallback` while configuration loads and passes configuration failures to the nearest error boundary when no cached configuration is available. It does not require the visitor to be signed in.
