---
slug: auth-code-input
path: /docs/auth-code-input
title: Authentication code input
description: Collect a six-digit one-time code.
order: 104
locale: en
section: components
type: reference
---

# Authentication code input

Place `AuthCodeInput` inside your form. The six slots submit one string under `name`, so leading zeroes are preserved. The field supports typing, pasting a code, and one-time-code autofill. It is required by default; set `required` to `false` to allow an empty field.

Verify the submitted code on the server. Pass a localized `error` to show a failure next to the field. In Effect UI, redact the value before putting it in a message; the form submit handler receives a plain string.

## Installation

```sh
bun add @krak-stack/auth
```
