---
slug: two-factor
path: /docs/two-factor
title: TwoFactor
description: Terminez la deuxième étape de vérification lors de la connexion.
order: 106
locale: fr
section: components
type: reference
---

# TwoFactor

Montez `TwoFactor` sur `/2fa` pour terminer la connexion avec un code d’application d’authentification, un code reçu par courriel ou un code de secours.

Avec React, le composant actualise la session et redirige la personne après la vérification. Avec Effect UI HTML, utilisez `TwoFactorLive` et gérez son événement `Authenticated` dans l’application hôte pour actualiser la session et effectuer la redirection.
