---
slug: oauth-consent
path: /docs/oauth-consent
title: OAuthConsent
description: Permettez à l’utilisateur d’accepter ou de refuser une demande OAuth signée.
order: 111
locale: fr
section: auth-pages
type: reference
---

# OAuthConsent

Affichez `OAuthConsent` sur `/consent` sans réserver la route aux visiteurs non connectés. Il affiche le client OAuth, les autorisations demandées et, au besoin, un choix d’organisation. Le fournisseur valide la demande signée et traite la décision.

React lit la demande signée dans la route courante. Dans Effect UI · HTML, passez la chaîne de requête de la route à `readConsentAuthorization`, puis utilisez votre routeur pour traiter l’événement `Navigate`.

Consultez [MCP et OAuth](/docs/mcp-oauth) pour configurer les routes et le proxy.
