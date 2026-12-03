---
slug: organization-access-required
path: /docs/organization-access-required
title: OrganizationAccessRequired
description: Expliquez au visiteur qu’il doit avoir accès à une organisation.
order: 110
locale: fr
section: components
type: reference
---

# OrganizationAccessRequired

La vue Effect UI reçoit `accountEmail` de l’application hôte ou le lit grâce à sa requête de session lorsque `loadSession` est activé. Gérez `SwitchRequested` dans l’application hôte et transmettez `switchStatus` pour afficher la déconnexion en cours ou son échec.

Affichez cet écran après avoir déterminé que le visiteur n’a pas accès à l’organisation. Fournissez `organizationName` et, si nécessaire, une adresse de contact, une URL de connexion ou des actions propres à l’application. L’écran ne vérifie pas lui-même les droits d’accès.
