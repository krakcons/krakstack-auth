---
slug: verify-email
path: /docs/verify-email
title: VerifyEmail
description: Verify an email address with a one-time code.
order: 103
locale: en
section: auth-pages
type: reference
---

# VerifyEmail

In Effect UI, use `VerifyEmailLive` for the default auth transport. After `Verified`, refresh the session and navigate from the host. Use the raw `VerifyEmail` view with your own `RunEmailVerification` layer when the host supplies the transport.

Mount `VerifyEmail` on `/verify-email`. The form accepts an email address and a six-digit code and lets the visitor request a new code. Use `defaultRedirectTo` to set the fallback destination after verification.
