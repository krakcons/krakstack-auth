---
slug: organization-members
path: /docs/organization-members
title: OrganizationMembersTable
description: List the active organization’s members.
order: 117
locale: en
section: components
type: reference
---

# OrganizationMembersTable

Embed the member table on your own page without mounting [OrganizationSwitcher](/docs/organization-switcher). Mount it under [KrakstackAuthProvider](/docs/auth-provider) to read the active organization and signed-in user, and under `KrakstackProvider` for the locale. No props are needed for a read-only list.

Handle row actions in the host view to open an editor or run a mutation. The API still authorizes each request. Use [OrganizationInvitationsTable](/docs/organization-invitations) to list sent invitations separately.

To display project-managed members instead, use [MembersTable](/docs/members-table).
