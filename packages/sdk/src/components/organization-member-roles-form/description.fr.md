---
slug: organization-member-role-editor
path: /docs/organization-member-role-editor
title: OrganizationMemberRolesForm
description: Modifier les rôles d’un membre depuis un formulaire intégré.
order: 119
locale: fr
section: components
type: reference
---

# OrganizationMemberRolesForm

Pour gérer les rôles et leur enregistrement dans votre propre projet, utilisez [MemberRolesForm](/docs/member-roles-form).

Passez l’identifiant d’adhésion `memberId` (et non l’identifiant utilisateur) et la chaîne `role` actuelle. Le formulaire cible l’organisation active de `KrakstackAuthProvider`, sauf si vous passez `organizationId`. Il enregistre tous les rôles sélectionnés ensemble et conserve la sélection si le serveur refuse la modification.

Après l’enregistrement des rôles par Auth, React appelle `onSubmit(roles)` et Effect UI HTML émet `Submit` avec `roles`. Le composant parent gère la navigation et fournit les boutons de retour ou d’annulation.
