---
slug: member-roles-form
path: /docs/member-roles-form
title: MemberRolesForm
legacySlugs: [member-form]
description: Modifier les rôles d’un membre avec les options et la logique d’enregistrement du projet.
order: 131
locale: fr
section: components
type: reference
---

# MemberRolesForm

`MemberRolesForm` gère la sélection des rôles. Votre projet fournit les options et prend en charge la validation et l’enregistrement. Aucun fournisseur Auth n’est requis. Pour modifier les rôles d’une organisation gérée par Auth, utilisez [OrganizationMemberRolesForm](/docs/organization-member-role-editor).

## Installation

Exécutez `bun add @krak-stack/auth`. Avec React, importez le composant depuis `@krak-stack/auth/member-roles-form/react` et traitez `onSubmit`. Passez `defaultValue` pour initialiser la sélection. Pour la gérer vous-même, passez `value` et mettez-la à jour dans `onChange`.

## Effect UI HTML

Importez `MemberRolesForm` depuis `@krak-stack/auth/member-roles-form/html`. Avec `onEmit`, traitez les événements suivants : `Submit` contient les rôles à enregistrer et `Changed` signale les modifications. Si vous passez `value`, mettez-la à jour dans le composant parent à la réception de `Changed`.

## Validation et enregistrement

- Utilisez `pending` pour désactiver le formulaire pendant l’enregistrement. Utilisez `submitDisabled` pour bloquer l’envoi sans désactiver la sélection.
- Passez `error` pour afficher une erreur de validation ou d’enregistrement. Définissez `invalid` si la sélection est invalide. Le composant n’exige pas de sélectionner au moins un rôle : appliquez cette règle dans votre projet si nécessaire.
- Placez les boutons de retour ou d’annulation à l’extérieur du formulaire. Le composant parent gère la navigation.
- Les messages sont fournis en français et en anglais. Passez `locale` pour remplacer la langue du `KrakstackProvider` le plus proche, ou `messages` pour personnaliser certains textes.
