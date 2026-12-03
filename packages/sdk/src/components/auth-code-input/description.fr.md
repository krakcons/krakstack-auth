---
slug: auth-code-input
path: /docs/auth-code-input
title: Champ de code d’authentification
description: Recueillez un code à usage unique de six chiffres.
order: 104
locale: fr
section: components
type: reference
---

# Champ de code d’authentification

Placez `AuthCodeInput` dans votre formulaire. Les six cases envoient une seule chaîne sous le nom indiqué par `name`, ce qui conserve les zéros initiaux. Le champ prend en charge la saisie, le collage d’un code et le remplissage automatique du code à usage unique. Il est obligatoire par défaut. Passez `required: false` pour autoriser un champ vide.

Vérifiez le code soumis sur le serveur. Passez un message `error` traduit pour afficher une erreur à côté du champ. Avec Effect UI, protégez la valeur avec `Redacted` avant de la placer dans un message : le gestionnaire de soumission reçoit une chaîne en clair.

## Installation

```sh
bun add @krak-stack/auth
```
