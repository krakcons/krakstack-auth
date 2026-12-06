---
slug: api-key-form
path: /docs/api-key-form
title: ApiKeyForm
description: Créez ou modifiez une clé API pour une personne ou une organisation.
order: 125
locale: fr
section: components
type: reference
---

# ApiKeyForm

Passez `scope` et `ownerId` pour viser une personne ou une organisation autorisée. Omettez `keyData` pour créer une clé ou passez le résumé d’une clé existante pour la modifier.

L’interface hôte reçoit `Created` avec le secret masqué ou `Saved` après une modification. Affichez le nouveau secret une seule fois, puis effacez-le sans le journaliser ni le conserver.

Installez le SDK avec `bun add @krak-stack/auth`.
