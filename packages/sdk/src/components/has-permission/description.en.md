---
slug: has-permission
path: /docs/has-permission
title: Permission guard
description: Show interface controls only when a project action is granted.
order: 116
locale: en
section: components
type: reference
---

# Permission guard

The React guard reads the active organization’s grants from `KrakstackAuthProvider` unless you pass `permissions` explicitly. In Effect UI, pass the effective project actions from your host as `permissions` and the gated view as the `content` slot.

This guard only controls presentation. Enforce the same permission independently on every protected server endpoint.
