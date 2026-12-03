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

Dans React, `useKrakstackAuth()` expose le modèle Effect UI partagé (`model` et `send`), ainsi que le résultat de la session, la configuration du projet et la langue. Dans Effect UI HTML, les composants descendants lisent `AuthProviderState` et le composant hôte utilise `provideAuth`.

Enveloppez les routes qui utilisent le SDK dans `KrakstackAuthProvider`. Il leur fournit la configuration du projet, l’URL de base de l’API d’authentification et la langue.

Consultez [Composants React et CSS](/docs/components) pour la configuration de Tailwind, la synchronisation de la langue et les hooks du fournisseur.
