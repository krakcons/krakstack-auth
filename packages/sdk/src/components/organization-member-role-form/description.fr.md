---
slug: organization-member-role-editor
path: /docs/organization-member-role-editor
title: OrganizationMemberRoleForm
description: Modifier les rôles d’un membre depuis un formulaire intégré.
order: 119
locale: fr
section: components
type: reference
---

# OrganizationMemberRoleForm

Passez l’identifiant d’adhésion `memberId` (et non l’identifiant utilisateur) et la chaîne `role` actuelle. Le formulaire cible l’organisation active de `KrakstackAuthProvider`, sauf si vous passez `organizationId`. Il enregistre tous les rôles sélectionnés ensemble et conserve la sélection si le serveur refuse la modification.

React appelle `onSaved` et Effect UI HTML émet `Saved`. Activez `showBack` si votre vue gère `onBack` ou `BackRequested`.
