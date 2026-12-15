# OrganizationSecuritySettings

Mount the component under [KrakstackAuthProvider](/docs/auth-provider). It uses the active organization and shows settings to owners and admins who aren't impersonating another user. It renders inline and handles OIDC configuration, DNS verification, activation, and removal. If you want a dialog, supply its title, description, and dismissal controls in the host. The server authorizes every request.

The preview uses a demo server. It does not save credentials or change live settings.
