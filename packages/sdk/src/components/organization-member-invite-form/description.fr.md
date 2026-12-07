---
slug: organization-member-invite
path: /docs/organization-member-invite
title: OrganizationMemberInviteForm
description: Inviter un collègue depuis les paramètres d’une organisation.
order: 118
locale: fr
section: components
type: reference
---

# OrganizationMemberInviteForm

Affichez le formulaire d’invitation sans monter [OrganizationSwitcher](/docs/organization-switcher). Il cible par défaut l’organisation active de `KrakstackAuthProvider`. Passez `organizationId` uniquement pour changer de cible. Le formulaire valide l’adresse courriel et permet à une personne autorisée de choisir un rôle.

Après l’envoi, React appelle `onSubmit` et Effect UI HTML émet `Submit`. L’interface hôte peut utiliser ce signal pour fermer une boîte de dialogue ou revenir aux paramètres.
