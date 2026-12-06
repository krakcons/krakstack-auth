---
slug: admin-user-ban-form
path: /docs/admin-user-ban-form
title: AdminUserBanForm
description: Confirm banning or unbanning a user from an admin interface.
order: 128
locale: en
section: components
type: reference
---

# AdminUserBanForm

Pass the selected `user` and either `ban` or `unban` as `action`. Show the target and the consequences beside the form, whether you render it inline or in a host-owned confirmation dialog. The server authorizes the mutation.

Refresh the host’s user list after `onSaved` in React or `Saved` in Effect UI HTML. Handle `onClose` or `Closed` when the user cancels.

Install with `bun add @krak-stack/auth`.
