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

Après l’enregistrement, React appelle `onSubmit` et Effect UI HTML émet `Submit`. Le résultat contient un `secret` masqué uniquement à la création. Affichez-le une seule fois, puis effacez-le sans le journaliser ni le conserver.

Installez le SDK avec `bun add @krak-stack/auth`.
