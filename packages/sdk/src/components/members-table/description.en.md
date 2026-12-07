---
slug: members-table
path: /docs/members-table
title: MembersTable
description: Display project-managed members and define actions for each row.
order: 130
locale: en
section: components
type: reference
---

# MembersTable

Use `MembersTable` when your project loads and manages its own members. It renders the rows you pass in and does not require an Auth provider or call the Auth API. For Auth-managed organizations, use [OrganizationMembersTable](/docs/organization-members).

The host supplies any visible heading or description.

## Installation

Run `bun add @krak-stack/auth`. For React, import from `@krak-stack/auth/members-table/react` and handle row actions with `onAction`.

## Effect UI HTML

Import `MembersTable` from `@krak-stack/auth/members-table/html` and pass the same data as `props`. Use `onEmit` to map `ActionRequested`, which carries `memberId` and `actionId`, to a message in your parent component.

## Data and actions

- Use a stable membership ID for each row and a `Date` for `joinedAt`. Each role has a `value` and a display `label`.
- Define actions once in `actions` and opt each row into them with `actionIds`. Omit `actionIds` for a read-only row.
- Pass `loading` while fetching, `error` when loading fails, and `pending` to prevent row actions during a mutation. Set `exportName` to enable export.
- English and French messages are built in. Pass `locale` to override the nearest `KrakstackProvider` locale, or `messages` to override individual strings.
- Action visibility is not authorization. Check permissions on your server before changing membership. Use [MemberRolesForm](/docs/member-roles-form) to edit roles.
