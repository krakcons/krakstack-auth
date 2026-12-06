---
slug: organization-member-role-editor
path: /docs/organization-member-role-editor
title: OrganizationMemberRoleForm
description: Edit a member’s organization roles from an inline form.
order: 119
locale: en
section: components
type: reference
---

# OrganizationMemberRoleForm

Pass the membership’s `memberId` (not the user ID) and its current `role` string. The form targets the active organization from `KrakstackAuthProvider` unless you pass `organizationId`. The editor saves all selected roles together and keeps the selection if the server rejects the update.

React calls `onSaved`; Effect UI HTML emits `Saved`. Set `showBack` if your host view handles `onBack` or `BackRequested`.
