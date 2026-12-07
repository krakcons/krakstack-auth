---
slug: organization-switcher
path: /docs/organization-switcher
title: OrganizationSwitcher
description: Let signed-in users switch their active organization.
order: 108
locale: en
section: components
type: reference
---

# OrganizationSwitcher

Place `OrganizationSwitcher` inside [KrakstackAuthProvider](/docs/auth-provider). Use it in the application header or sidebar so users can select their active organization.

In Effect UI HTML, use `onEmit.DialogChanged` to handle dialog requests, and `onEmit.Changed` to react to a successful switch. Set `hideTrigger: true` and pass `dialog` to open a dialog from another control.

Both renderers support editing localized organization profiles and contact details, managing members and their roles, configuring API keys, and managing SSO. These actions are shown according to the signed-in user’s permissions.

To create or edit an organization outside the switcher, use [OrganizationCreateForm](/docs/organization-create-form) or [OrganizationProfileForm](/docs/organization-profile-form). The profile form edits the active organization by default.

To build a standalone membership page, compose [OrganizationMembersTable](/docs/organization-members), [OrganizationInvitationsTable](/docs/organization-invitations), [OrganizationMemberInviteForm](/docs/organization-member-invite), and [OrganizationMemberRolesForm](/docs/organization-member-role-editor) without the switcher.
