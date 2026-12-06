---
slug: user-security-settings
path: /docs/user-security-settings
title: UserSecuritySettings
description: Let signed-in users manage their password, linked accounts, and two-factor authentication.
order: 127
locale: en
section: components
type: reference
---

# UserSecuritySettings

Mount these settings under [KrakstackAuthProvider](/docs/auth-provider). They work with the signed-in account and can render directly on a settings page without [UserButton](/docs/user-button).

Sign-in methods are always visible. Open Password or Google under Sign-in methods, or open the separate Two-factor authentication panel. Closing a panel or switching to another clears unfinished inputs and any two-factor setup codes from the form.

If you display these settings in a dialog, supply the title, description, and dismissal controls in the host.

Install with `bun add @krak-stack/auth`.
