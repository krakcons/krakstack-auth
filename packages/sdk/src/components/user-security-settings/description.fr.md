---
slug: user-security-settings
path: /docs/user-security-settings
title: UserSecuritySettings
description: Permettez aux personnes connectées de gérer leur mot de passe, leurs comptes liés et l’authentification à deux facteurs.
order: 127
locale: fr
section: components
type: reference
---

# UserSecuritySettings

Montez ces paramètres sous [KrakstackAuthProvider](/docs/auth-provider). Ils utilisent le compte connecté et peuvent s’afficher directement dans une page de paramètres sans [UserButton](/docs/user-button).

Les méthodes de connexion sont toujours visibles. Dépliez Mot de passe ou Google sous Méthodes de connexion, ou ouvrez le panneau distinct Authentification à deux facteurs. Fermer un panneau ou en ouvrir un autre efface les champs non enregistrés et les codes de configuration de l’authentification à deux facteurs du formulaire.

Si vous affichez ces paramètres dans une boîte de dialogue, placez le titre, la description et la commande de fermeture dans l’interface hôte.

Installez le SDK avec `bun add @krak-stack/auth`.
