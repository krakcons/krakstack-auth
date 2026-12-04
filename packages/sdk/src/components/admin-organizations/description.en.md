---
slug: admin-organizations
path: /docs/admin-organizations
title: AdminOrganizationsTable
description: List and manage organizations on a protected admin page.
order: 112
locale: en
section: components
type: reference
---

# AdminOrganizationsTable

Render this table beneath `KrakstackAuthProvider` on an admin route. To synchronize pagination and filters with the route, pass `search` and handle `onSearchChange` in React or the `SearchChanged` event in Effect UI HTML. Change `reloadKey` to refresh after an external change. The server must enforce admin access.
