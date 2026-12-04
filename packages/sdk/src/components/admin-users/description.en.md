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

The server must enforce admin access for user data and actions.
