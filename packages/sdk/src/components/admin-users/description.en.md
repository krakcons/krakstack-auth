---
slug: admin-users
path: /docs/admin-users
title: AdminUsersTable
description: List and manage users on a protected admin page.
order: 114
locale: en
section: components
type: reference
---

# AdminUsersTable

Render this table on an admin route. In React, use `search` and `onSearchChange` to synchronize pagination and filters with the route. Without a callback, `search` seeds the table’s local query. In Effect UI HTML, pass the route’s search state as `search` and handle the `SearchChanged` event to update it. Omit `search` to let the table manage its own query.

The Ban and Unban row actions open `AdminUserBanForm`. To reuse it outside the table, import it from `@krak-stack/auth/admin-user-ban-form/react` or `@krak-stack/auth/admin-user-ban-form/html`. Mount it for the selected user and action, then unmount it on cancel or success. Refresh the host data on success. The role column is read-only.

The server must enforce admin access for user data and actions.
