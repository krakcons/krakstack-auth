---
slug: admin-users
path: /docs/admin-users
title: AdminUsersTable
description: Listez et gérez les utilisateurs sur une page d’administration protégée.
order: 114
locale: fr
section: components
type: reference
---

# AdminUsersTable

Affichez ce tableau sur une route d’administration. Dans React, utilisez `search` et `onSearchChange` pour synchroniser la pagination et les filtres avec la route. Sans fonction de rappel, `search` initialise la recherche locale du tableau. Dans Effect UI HTML, passez l’état de recherche de la route dans `search` et traitez l’événement `SearchChanged` pour le mettre à jour. Omettez `search` pour laisser le tableau gérer sa propre recherche.

Le serveur doit vérifier les droits d’administration pour l’accès aux données et les actions sur les utilisateurs.
