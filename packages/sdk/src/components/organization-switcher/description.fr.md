---
slug: organization-switcher
path: /docs/organization-switcher
title: OrganizationSwitcher
description: Permettez aux utilisateurs connectés de changer d’organisation active.
order: 108
locale: fr
section: components
type: reference
---

# OrganizationSwitcher

Placez `OrganizationSwitcher` dans [KrakstackAuthProvider](/docs/auth-provider). Utilisez-le dans l’en-tête ou la barre latérale de l’application pour permettre aux utilisateurs de choisir leur organisation active.

Dans Effect UI HTML, utilisez `onEmit.DialogChanged` pour traiter les demandes d’ouverture ou de fermeture et `onEmit.Changed` pour réagir à un changement d’organisation réussi. Passez `hideTrigger: true` et `dialog` pour ouvrir une boîte de dialogue à partir d’une autre commande.

Les deux rendus permettent de modifier le profil et les coordonnées de l’organisation dans chaque langue, de gérer les membres et leurs rôles, de configurer les clés API et de gérer le SSO. Les actions proposées dépendent des autorisations de la personne connectée.
