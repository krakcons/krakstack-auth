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

Render `OAuthConsent` on `/consent` without putting the route behind a guest-only guard. It shows the OAuth client, requested permissions, and organization selection when required. The provider validates the signed request and handles the decision.

React reads the signed query from the current route. In Effect UI · HTML, pass the route’s search string through `readConsentAuthorization` and handle the `Navigate` event with your host router.

See [MCP and OAuth](/docs/mcp-oauth) for routing and proxy setup.
