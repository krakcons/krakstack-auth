---
slug: members-table
path: /docs/members-table
title: MembersTable
description: Afficher les membres d’un projet et définir les actions de chaque ligne.
order: 130
locale: fr
section: components
type: reference
---

# MembersTable

Utilisez `MembersTable` lorsque votre projet charge et gère ses propres membres. Le composant affiche les lignes fournies, sans fournisseur Auth ni appel à l’API Auth. Pour les organisations gérées par Auth, utilisez [OrganizationMembersTable](/docs/organization-members).

Le composant parent fournit tout titre ou toute description visible.

## Installation

Exécutez `bun add @krak-stack/auth`. Avec React, importez le composant depuis `@krak-stack/auth/members-table/react` et traitez les actions de ligne avec `onAction`.

## Effect UI HTML

Importez `MembersTable` depuis `@krak-stack/auth/members-table/html` et passez les mêmes données dans `props`. Avec `onEmit`, convertissez l’événement `ActionRequested`, qui contient `memberId` et `actionId`, en un message du composant parent.

## Données et actions

- Utilisez un identifiant d’adhésion stable pour chaque ligne et une valeur `Date` pour `joinedAt`. Chaque rôle comprend une valeur `value` et un libellé `label`.
- Définissez les actions dans `actions`, puis indiquez celles qui s’appliquent à chaque ligne dans `actionIds`. Omettez `actionIds` pour une ligne en lecture seule.
- Passez `loading` pendant le chargement, `error` en cas d’échec et `pending` pour bloquer les actions pendant une modification. Renseignez `exportName` pour activer l’exportation.
- Les messages sont fournis en français et en anglais. Passez `locale` pour remplacer la langue du `KrakstackProvider` le plus proche, ou `messages` pour personnaliser certains textes.
- La visibilité d’une action ne constitue pas une autorisation. Vérifiez les permissions sur le serveur avant de modifier une adhésion. Utilisez [MemberRolesForm](/docs/member-roles-form) pour modifier les rôles.
