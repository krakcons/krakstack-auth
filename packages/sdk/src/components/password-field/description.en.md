---
slug: password-field
path: /docs/password-field
title: Password field
description: Render a password field for sign-in or a new password.
order: 115
locale: en
section: components
type: reference
---

# Password field

Use `current-password` for sign-in and `new-password` when creating or changing a password. The React field plugs into Effect Form; the HTML field participates in a native form and uses effectcn and Effect UI Kit for accessible labels and errors.

An optional recovery action is available for current passwords only. In React, provide `recovery.onClick`; in Effect UI, handle the `RecoveryRequested` event. Keep submission and recovery behavior in the host. The HTML component does not store the password in its model or send it in an Effect UI message.

## Installation

```sh
bun add @krak-stack/auth
```
