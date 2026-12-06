---
"@krak-stack/auth": minor
---

Standardize standalone auth components across React and Effect UI HTML. Update imports to the new subpaths and exports:

| Old subpath | New subpath | New export |
| --- | --- | --- |
| `password-field` | `password-input` | `PasswordInput` |
| `organization-members` | `organization-members-table` | `OrganizationMembersTable` |
| `organization-invitations` | `organization-invitations-table` | `OrganizationInvitationsTable` |
| `organization-member-invite` | `organization-member-invite-form` | `OrganizationMemberInviteForm` |
| `organization-member-role-editor` | `organization-member-role-form` | `OrganizationMemberRoleForm` |

Append `/react` or `/html` as before. In React, pass `name`, `label`, and `autoComplete` directly to `PasswordInput` instead of binding an Effect Form field. Pass `onRecoveryRequested` to handle password recovery.

Use `ApiKeysTable` and `ApiKeyForm` to build custom API key workflows. `UserButton` and `OrganizationSwitcher` still provide built-in API key management. The SDK no longer directly depends on `@lucas-barake/effect-form-react` or `@effect/atom-react`, and requires `@krak-stack/registry` 0.11.10 or later.

Use `OrganizationSecuritySettings` from `organization-security-settings/react` or `organization-security-settings/html` to manage organization SSO outside the switcher.
