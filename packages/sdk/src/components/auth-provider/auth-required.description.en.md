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

In React, pass your page as `children`. In Effect UI HTML, supply the page in the `content` slot and optional loading content in the `fallback` slot.
