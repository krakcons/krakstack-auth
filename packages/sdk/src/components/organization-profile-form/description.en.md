---
slug: organization-profile-form
path: /docs/organization-profile-form
title: OrganizationProfileForm
description: Edit an existing organization’s profile without mounting OrganizationSwitcher.
order: 122
locale: en
section: components
type: reference
---

# OrganizationProfileForm

Under `KrakstackAuthProvider`, the form edits the active organization by default. Pass `organization` to edit a specific organization instead. If neither target is available, the form does not render. To create an organization, use [OrganizationCreateForm](/docs/organization-create-form).

The form pre-fills the organization’s details and lets authorized users update the name, slug, branding, and contact details. The API authorizes each save.

Render it inline or inside a host-owned dialog. Put the title and description outside the form. Use React’s `onSubmit` callback or Effect UI HTML’s `Submit` event to update host-owned display state.

Install the SDK with `bun add @krak-stack/auth`.
