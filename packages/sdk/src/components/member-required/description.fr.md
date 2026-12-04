---
slug: member-required
path: /docs/member-required
title: MemberRequired
description: Réservez le contenu protégé aux membres d’une organisation donnée.
order: 109
locale: fr
section: components
type: reference
---

# MemberRequired

Fournissez l’identifiant `organizationId` requis. Le composant affiche les enfants React ou l’emplacement `content` en Effect HTML après confirmation de l’appartenance par le serveur. Si une personne connectée a une invitation en attente, le composant lui propose de l’accepter.

En Effect HTML, placez le composant dans `KrakstackAuthProvider` avec le chargement de la session activé. Le composant fournit la requête d’appartenance et la commande d’invitation ; utilisez `provideAuth` pour fournir les couches du fournisseur.

Le composant contrôle uniquement l’affichage. Vérifiez l’appartenance à l’organisation sur le serveur avant de renvoyer des données privées ou d’accepter des modifications.
