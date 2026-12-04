---
slug: admin-organization-form
path: /docs/admin-organization-form
title: AdminOrganizationForm
description: Create or edit an organization from an admin page.
order: 113
locale: en
section: components
type: reference
---

# AdminOrganizationForm

Omit `organization` to create one, or pass an existing organization to edit it. In React, provide `onSaved` to refresh the list and `onClose` to close the form. In Effect UI HTML, handle `Saved` to refresh the list and unmount the form, and handle `Closed` to unmount it without saving.
