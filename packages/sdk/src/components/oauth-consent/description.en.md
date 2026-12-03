---
slug: oauth-consent
path: /docs/oauth-consent
title: OAuthConsent
description: Let the user approve or deny a signed OAuth authorization request.
order: 111
locale: en
section: auth-pages
type: reference
---

# OAuthConsent

Render `OAuthConsent` on `/consent` without putting the route behind a guest-only guard. The component reads the signed request, shows the OAuth client and requested permissions, and sends the user’s decision to the provider.


See [MCP and OAuth](/docs/mcp-oauth) for routing and proxy setup.
