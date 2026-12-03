---
slug: password-field
path: /docs/password-field
title: Champ de mot de passe
description: Affichez un champ de connexion ou de création de mot de passe.
order: 115
locale: fr
section: components
type: reference
---

# Champ de mot de passe

Utilisez `current-password` pour la connexion et `new-password` pour créer ou modifier un mot de passe. Le champ React s’intègre à Effect Form. Le champ HTML participe à un formulaire natif et utilise effectcn et Effect UI Kit pour les libellés et messages d’erreur accessibles.

Une action facultative de récupération est disponible uniquement pour les mots de passe actuels. En React, fournissez `recovery.onClick`. Avec Effect UI, gérez l’événement `RecoveryRequested`. L’application hôte gère l’envoi et la récupération. Le composant HTML ne stocke pas le mot de passe dans son modèle et ne le transmet pas dans un message Effect UI.

## Installation

```sh
bun add @krak-stack/auth
```
