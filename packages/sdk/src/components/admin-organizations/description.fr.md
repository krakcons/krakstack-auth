---
slug: admin-organizations
path: /docs/admin-organizations
title: AdminOrganizationsTable
description: Listez et gérez les organisations sur une page d’administration protégée.
order: 112
locale: fr
section: components
type: reference
---

# AdminOrganizationsTable

Affichez ce tableau sous `KrakstackAuthProvider` sur une route d’administration. Pour synchroniser la pagination et les filtres avec la route, passez `search` et traitez `onSearchChange` dans React ou l’événement `SearchChanged` dans Effect UI HTML. Modifiez `reloadKey` pour actualiser les données après une modification externe. Le serveur doit vérifier les droits d’administration.
