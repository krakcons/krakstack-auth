---
slug: user-button
path: /docs/user-button
title: UserButton
description: Add an account menu with profile settings and sign-out.
order: 107
locale: en
section: components
type: reference
---

# UserButton

Place `UserButton` inside [KrakstackAuthProvider](/docs/auth-provider). Use `signOutRedirect` to choose where the user lands after signing out, or `menuActions` to add application-owned links.

Both renderers open profile and contact editing, account security, API keys, and any administrative or deletion actions available to the signed-in user.

In Effect UI HTML, use `UserButtonLive` for the SDK’s auth services. Handle `SignedOut` and `ImpersonationStopped` to navigate or reload after success. Use `DialogChanged` if your app controls which panel is open. The `menuActions`, `triggerBadge`, and `unauthenticated` slots accept custom content.
