---
slug: organization-member-invite
path: /docs/organization-member-invite
title: OrganizationMemberInviteForm
description: Invite a teammate from an organization settings page.
order: 118
locale: en
section: components
type: reference
---

# OrganizationMemberInviteForm

Render the invitation form without mounting [OrganizationSwitcher](/docs/organization-switcher). It targets the active organization from `KrakstackAuthProvider` by default. Pass `organizationId` only to override that target. The form validates the email and lets an authorized member choose a role.

React calls `onSubmit` after a successful invitation. Effect UI HTML emits `Submit`. The host can use this signal to dismiss a dialog or return to settings.
