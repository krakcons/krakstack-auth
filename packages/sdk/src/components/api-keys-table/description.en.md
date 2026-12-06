---
slug: api-keys-table
path: /docs/api-keys-table
title: ApiKeysTable
description: List API keys for a user or organization without exposing their secrets.
order: 124
locale: en
section: components
type: reference
---

# ApiKeysTable

Pass `scope` and `ownerId` to choose an authorized target. The table shows key summaries, never full keys. Enable editing or deletion only when the host handles the corresponding row actions. Compose it with [ApiKeyForm](/docs/api-key-form) for create and edit workflows.

Install with `bun add @krak-stack/auth`.
