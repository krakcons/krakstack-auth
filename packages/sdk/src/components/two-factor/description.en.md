---
slug: two-factor
path: /docs/two-factor
title: TwoFactor
description: Complete the second verification step during sign-in.
order: 106
locale: en
section: components
type: reference
---

# TwoFactor

Mount `TwoFactor` on `/2fa` to complete sign-in with an authenticator app, an email code, or a backup code.

React refreshes the session and navigates after verification. With Effect UI HTML, use `TwoFactorLive` and handle its `Authenticated` event in the host to refresh the session and navigate.
