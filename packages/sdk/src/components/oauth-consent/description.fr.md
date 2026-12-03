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

Affichez `OAuthConsent` sur `/consent` sans réserver la route aux visiteurs non connectés. Le composant lit la demande signée, affiche le client OAuth et les autorisations demandées, puis transmet la décision de l’utilisateur au fournisseur.


Consultez [MCP et OAuth](/docs/mcp-oauth) pour configurer les routes et le proxy.
