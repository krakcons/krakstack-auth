---
slug: organization-access-required
path: /docs/organization-access-required
title: OrganizationAccessRequired
description: Explain that a visitor needs access to an organization.
order: 110
locale: en
section: components
type: reference
---

# OrganizationAccessRequired

The Effect UI view accepts a host-provided `accountEmail`, or can read it through its session query when `loadSession` is enabled. Handle `SwitchRequested` in the host and pass `switchStatus` back to show pending or failed sign-out.

Render this screen after your application determines that the visitor lacks access. Supply `organizationName` and optionally a contact address, sign-in URL, or app-specific actions. The screen itself does not check access.
