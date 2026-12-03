---
slug: auth-provider
path: /docs/auth-provider
title: KrakstackAuthProvider
description: Partagez la session d’authentification et la configuration du projet dans React et Effect UI HTML.
order: 100
locale: fr
section: components
type: reference
---

# KrakstackAuthProvider

Dans React, `useAuth()` donne accès au modèle Effect UI du fournisseur (`model` et `send`), à la configuration du projet et à la langue. Utilisez `useSession()` pour lire le résultat de la session avec ou sans fournisseur. Dans Effect UI HTML, les composants descendants lisent `AuthProviderState` et le composant hôte utilise `provideAuth`.

Enveloppez les routes qui utilisent le SDK dans `KrakstackAuthProvider`. Il leur fournit la configuration du projet, l’URL de base de l’API d’authentification et la langue.

Les exemples d’utilisation montrent une configuration limitée à la session (`loadConfig: false`) et une configuration de projet qui charge les organisations avec `loadOrganizations`. Le message `AuthProviderMessage.RefreshSession()` actualise la session et les requêtes d’organisation activées, sans connecter ni déconnecter la personne.

Consultez [Composants React et CSS](/docs/components) pour la configuration de Tailwind, la synchronisation de la langue et les hooks du fournisseur.
