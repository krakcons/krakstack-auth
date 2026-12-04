---
slug: user-button
path: /docs/user-button
title: UserButton
description: Ajoutez un menu de compte avec les paramètres du profil et la déconnexion.
order: 107
locale: fr
section: components
type: reference
---

# UserButton

Placez `UserButton` dans [KrakstackAuthProvider](/docs/auth-provider). Utilisez `signOutRedirect` pour choisir la destination après la déconnexion, ou `menuActions` pour ajouter des liens propres à votre application.

Les deux rendus ouvrent les paramètres du profil, des coordonnées, de la sécurité et des clés API, ainsi que les actions d’administration ou de suppression auxquelles la personne connectée a accès.

Dans Effect UI HTML, utilisez `UserButtonLive` pour les services d’authentification du SDK. Gérez `SignedOut` et `ImpersonationStopped` pour naviguer ou actualiser la page après la réussite de l’action. Utilisez `DialogChanged` si votre application contrôle le panneau ouvert. Les emplacements `menuActions`, `triggerBadge` et `unauthenticated` acceptent du contenu personnalisé.
