---
slug: api-key-form
path: /docs/api-key-form
title: ApiKeyForm
description: Create or edit an API key for a user or organization.
order: 125
locale: en
section: components
type: reference
---

# ApiKeyForm

Pass `scope` and `ownerId` to target an authorized user or organization. Omit `keyData` to create a key; pass an existing key summary to edit it.

The host receives `Created` with the redacted secret or `Saved` after an edit. Reveal a new secret once, then discard it without logging or persisting it.

Install with `bun add @krak-stack/auth`.
