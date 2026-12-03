---
slug: has-permission
path: /docs/has-permission
title: Garde d’autorisation
description: Affichez les commandes de l’interface uniquement si l’action est autorisée.
order: 116
locale: fr
section: components
type: reference
---

# Garde d’autorisation

Le garde React lit les droits de l’organisation active depuis `KrakstackAuthProvider`, sauf si `permissions` est fourni explicitement. Dans Effect UI, transmettez les actions autorisées par l’application hôte dans `permissions` et la vue protégée dans l’emplacement `content`.

Ce garde ne contrôle que l’affichage. Vérifiez la même autorisation indépendamment sur chaque point d’accès protégé du serveur.
