# OrganizationMemberRolesForm

Pass the membership’s `memberId` (not the user ID) and its current `role` string. The form targets the active organization from `KrakstackAuthProvider` unless you pass `organizationId`. The editor saves all selected roles together and keeps the selection if the server rejects the update.

After Auth saves the roles, React calls `onSubmit(roles)` and Effect UI HTML emits `Submit` with `roles`. The host owns navigation and supplies any Back or Cancel controls.

For project-managed roles and persistence, use [MemberRolesForm](/docs/member-roles-form).
