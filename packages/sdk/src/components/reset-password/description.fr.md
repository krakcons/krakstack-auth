---
slug: reset-password
path: /docs/reset-password
title: ResetPassword
description: Gérez les demandes et les liens de réinitialisation de mot de passe.
order: 105
locale: fr
section: components
type: reference
---

# ResetPassword

Montez `ResetPassword` sur `/reset-password`. Sans jeton, le composant demande un lien, affiche une confirmation et permet le renvoi après une minute. Avec un jeton, il accepte un nouveau mot de passe et ferme la session du navigateur.

React lit le jeton et la confirmation dans la route, puis redirige vers la connexion après la réinitialisation. Dans Effect UI HTML, passez l’URL de rappel dans `redirectTo`, le jeton protégé dans `token` s’il est présent et, au besoin, une `confirmation` fournie par la route. Gérez l’événement `PasswordChanged` pour rediriger après la réinitialisation.
