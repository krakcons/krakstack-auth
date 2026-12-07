---
slug: member-roles-form
path: /docs/member-roles-form
title: MemberRolesForm
legacySlugs: [member-form]
description: Edit a member’s roles using your project’s own role options and save logic.
order: 131
locale: en
section: components
type: reference
---

# MemberRolesForm

`MemberRolesForm` manages the role selection. Your project supplies the role options and handles validation and saving. No Auth provider is required. For Auth-managed organization roles, use [OrganizationMemberRolesForm](/docs/organization-member-role-editor).

## Installation

Run `bun add @krak-stack/auth`. For React, import from `@krak-stack/auth/member-roles-form/react` and handle `onSubmit`. Pass `defaultValue` to seed the draft. To manage the draft yourself, pass `value` and update it in `onChange`.

## Effect UI HTML

Import `MemberRolesForm` from `@krak-stack/auth/member-roles-form/html`. Map events with `onEmit`: `Submit` carries the selected `roles` to save, and `Changed` reports edits. If you pass `value`, update it in the parent when `Changed` fires.

## Validation and saving

- Use `pending` while saving to disable the form. Use `submitDisabled` to prevent submission without disabling role selection.
- Pass `error` to display a validation or save error. Set `invalid` when the selection itself is invalid. The component does not require at least one role; enforce that rule in your project if needed.
- Render any Back or Cancel controls outside the form. The host owns navigation.
- English and French messages are built in. Pass `locale` to override the nearest `KrakstackProvider` locale, or `messages` to override individual strings.
