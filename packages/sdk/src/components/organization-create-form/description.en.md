---
slug: organization-create-form
path: /docs/organization-create-form
title: OrganizationCreateForm
description: Let a signed-in user create an organization without mounting OrganizationSwitcher.
order: 121
locale: en
section: components
type: reference
---

# OrganizationCreateForm

Render the form inline or inside a dialog owned by your application. The form suggests a slug from the name and lets the user add localized names, branding, and contact details. Set `activateOnCreate` to make the new organization active after creation.

Use React’s `onSubmit` callback or Effect UI HTML’s `Submit` event to react to a successful create. Put the title and description in the host, outside the form.

Install the SDK with `bun add @krak-stack/auth`.
