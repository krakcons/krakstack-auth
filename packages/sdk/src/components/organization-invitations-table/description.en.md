---
slug: organization-invitations
path: /docs/organization-invitations
title: OrganizationInvitationsTable
description: List pending and expired invitations sent by the active organization.
order: 120
locale: en
section: components
type: reference
---

# OrganizationInvitationsTable

Place the list inside `KrakstackProvider` and [KrakstackAuthProvider](/docs/auth-provider). It uses the provider’s locale, auth URL, and active organization without requiring props. Enable `loadActiveOrganization` on the auth provider to use the organization’s slug for exports and identify owners and admins who can cancel invitations.

To handle a cancellation, pass `onCancelInvitation` in React or handle `CancelInvitation` in Effect UI HTML. The list requests the action; your application performs the mutation and handles errors. Set `pending` while cancellation is in progress. Expired invitations cannot be canceled from the list.
