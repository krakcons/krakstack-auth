---
slug: api-keys-table
path: /docs/api-keys-table
title: ApiKeysTable
description: Affichez les clés API d’une personne ou d’une organisation sans exposer leurs secrets.
order: 124
locale: fr
section: components
type: reference
---

# ApiKeysTable

Passez `scope` et `ownerId` pour choisir une cible autorisée. Le tableau affiche des résumés, jamais les clés complètes. Activez la modification ou la suppression seulement si l’interface hôte gère les actions correspondantes. Combinez-le avec [ApiKeyForm](/docs/api-key-form) pour créer ou modifier une clé.

Installez le SDK avec `bun add @krak-stack/auth`.
