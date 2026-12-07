---
slug: organization-profile-form
path: /docs/organization-profile-form
title: OrganizationProfileForm
description: Modifiez le profil d’une organisation existante sans monter OrganizationSwitcher.
order: 122
locale: fr
section: components
type: reference
---

# OrganizationProfileForm

Sous `KrakstackAuthProvider`, le formulaire modifie par défaut l’organisation active. Passez `organization` pour cibler une organisation précise. En l’absence de cible, le formulaire ne s’affiche pas. Pour créer une organisation, utilisez [OrganizationCreateForm](/docs/organization-create-form).

Le formulaire préremplit les renseignements de l’organisation et permet aux personnes autorisées de modifier le nom, l’identifiant d’URL, les éléments visuels et les coordonnées. L’API vérifie les autorisations à chaque enregistrement.

Affichez-le directement dans la page ou dans une boîte de dialogue gérée par votre application. Placez le titre et la description en dehors du formulaire. Utilisez `onSubmit` dans React ou l’événement `Submit` dans Effect UI HTML pour actualiser l’affichage.

Installez le SDK avec `bun add @krak-stack/auth`.
