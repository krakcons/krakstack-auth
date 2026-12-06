---
slug: organization-invitations
path: /docs/organization-invitations
title: OrganizationInvitationsTable
description: Afficher les invitations en attente et expirées envoyées par l’organisation active.
order: 120
locale: fr
section: components
type: reference
---

# OrganizationInvitationsTable

Placez la liste dans `KrakstackProvider` et [KrakstackAuthProvider](/docs/auth-provider). Elle utilise la langue, l’URL d’authentification et l’organisation active fournies par ces composants, sans propriété à transmettre. Activez `loadActiveOrganization` sur le fournisseur d’authentification pour utiliser le slug de l’organisation dans les exports et identifier les propriétaires et les administrateurs qui peuvent annuler une invitation.

Pour gérer une annulation, transmettez `onCancelInvitation` dans React ou traitez l’événement `CancelInvitation` dans Effect UI HTML. La liste émet la demande; votre application effectue la modification et gère les erreurs. Définissez `pending` pendant l’annulation. Les invitations expirées ne peuvent pas être annulées depuis la liste.
