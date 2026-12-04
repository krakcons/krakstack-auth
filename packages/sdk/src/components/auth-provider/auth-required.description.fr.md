---
slug: auth-required
path: /docs/auth-required
title: KrakstackAuthRequired
description: Attendez la configuration du projet avant d’afficher une route.
order: 101
locale: fr
section: components
type: reference
---

# KrakstackAuthRequired

Utilisez cette limite dans [KrakstackAuthProvider](/docs/auth-provider). Elle affiche `fallback` pendant le chargement et transmet les erreurs de configuration à la limite d’erreur la plus proche si aucune configuration n’est en cache. Elle n’exige pas que le visiteur soit connecté.

Dans React, passez la page via `children`. Dans Effect UI HTML, utilisez l’emplacement `content` pour la page et l’emplacement facultatif `fallback` pour le contenu de chargement.
