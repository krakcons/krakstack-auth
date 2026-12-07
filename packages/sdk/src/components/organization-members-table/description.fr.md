---
slug: organization-members
path: /docs/organization-members
title: OrganizationMembersTable
description: Afficher les membres de l’organisation active.
order: 117
locale: fr
section: components
type: reference
---

# OrganizationMembersTable

Pour afficher les membres gérés par votre propre projet, utilisez [MembersTable](/docs/members-table).

Intégrez le tableau des membres à votre propre page sans monter [OrganizationSwitcher](/docs/organization-switcher). Placez-le sous [KrakstackAuthProvider](/docs/auth-provider) pour obtenir l’organisation active et la personne connectée, et sous `KrakstackProvider` pour la langue. Aucune propriété n’est nécessaire pour une liste en lecture seule.

Gérez les actions de ligne dans la vue hôte pour ouvrir un formulaire ou lancer une modification. L’API vérifie toujours chaque requête. Utilisez [OrganizationInvitationsTable](/docs/organization-invitations) pour afficher séparément les invitations envoyées.
