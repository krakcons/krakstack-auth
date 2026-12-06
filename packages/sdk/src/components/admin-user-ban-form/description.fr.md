---
slug: admin-user-ban-form
path: /docs/admin-user-ban-form
title: AdminUserBanForm
description: Confirmez le bannissement ou la réintégration d’une personne depuis une interface d’administration.
order: 128
locale: fr
section: components
type: reference
---

# AdminUserBanForm

Passez la personne sélectionnée dans `user` et indiquez `ban` ou `unban` dans `action`. Indiquez la cible et les conséquences à côté du formulaire, dans la page ou dans une boîte de dialogue gérée par l’interface hôte. Le serveur vérifie l’autorisation.

Actualisez la liste après `onSaved` dans React ou `Saved` dans Effect UI HTML. Gérez `onClose` ou `Closed` pour fermer sans enregistrer.

Installez le SDK avec `bun add @krak-stack/auth`.
