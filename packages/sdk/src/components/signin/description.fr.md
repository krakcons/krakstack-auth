---
slug: signin
path: /docs/signin
title: Signin
description: Affichez le formulaire de connexion du SDK dans une route de votre application.
order: 102
locale: fr
section: components
type: reference
---

# Signin

Montez `Signin` sur votre route `/sign-in`. Le formulaire affiche les méthodes de connexion activées pour le projet. Passez `sso` pour proposer la détection de l’authentification unique de l’organisation et utilisez `defaultRedirectTo` pour définir la destination par défaut après la connexion.

Pour une page de connexion React personnalisée, passez sa route dans `signInPath` (par exemple, `/organization/login`). Les étapes de saisie du mot de passe et du code par courriel ainsi que le bouton Retour utilisent cette route. Sa valeur par défaut est `/sign-in`, indépendamment de `defaultRedirectTo`.

Consultez [Pages d’authentification](/docs/auth-pages) pour configurer le fournisseur et les routes.
