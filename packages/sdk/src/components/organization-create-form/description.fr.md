---
slug: organization-create-form
path: /docs/organization-create-form
title: OrganizationCreateForm
description: Permettez à une personne connectée de créer une organisation sans monter OrganizationSwitcher.
order: 121
locale: fr
section: components
type: reference
---

# OrganizationCreateForm

Affichez le formulaire directement dans la page ou dans une boîte de dialogue gérée par votre application. Le formulaire propose un identifiant d’URL à partir du nom et permet d’ajouter des noms traduits, des éléments visuels et des coordonnées. Activez `activateOnCreate` pour définir la nouvelle organisation comme active après sa création.

Utilisez `onSubmit` dans React ou l’événement `Submit` dans Effect UI HTML pour réagir à la création. Placez le titre et la description dans l’interface hôte, en dehors du formulaire.

Installez le SDK avec `bun add @krak-stack/auth`.
