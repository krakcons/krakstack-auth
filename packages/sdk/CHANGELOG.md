# @krak-stack/auth

## 0.9.0

### Minor Changes

- Customize account-menu admin table labels and styling, register project-owned admin tables, and hide Projects by default in the built-in Users and Organizations tables.

  Use KrakStack's international phone input in user and organization profiles. Edited numbers are saved in E.164 format with extensions stored separately.

## 0.8.5

### Patch Changes

- Generate the SDK reference from localized `registry-item.json` metadata and plain Markdown descriptions. The SDK remains npm-only; this does not change its runtime API or enable shadcn installs.

## 0.8.4

### Patch Changes

- Show the active organization’s associated projects in the Effect UI organization switcher menu and improve the styling of switcher items.
- Align member and API key dialog actions in React and Effect UI HTML: place Back above the title and primary actions below the description.

## 0.8.3

### Patch Changes

- Remove live invitation expiry timers from the Auth SDK, including the one that
  pulled React into Effect UI HTML. Expiration is still checked when rendering
  invitations and when acting on them.

  Update the minimum supported `@krak-stack/registry` version to `0.11.15`.

## 0.8.2

### Patch Changes

- Add reusable `MembersTable` and `MemberRolesForm` components for React and Effect UI HTML. Let hosts supply their own headings and handle dismissal.

  Standardize reusable form completion on React `onSubmit` and Effect UI HTML `Submit`. Move dismissal to the host.

  Rename `OrganizationMemberRoleForm` to `OrganizationMemberRolesForm`. Import it from `@krak-stack/auth/organization-member-roles-form/react` or `@krak-stack/auth/organization-member-roles-form/html`.

## 0.8.1

### Patch Changes

- Keep regular Google sign-in on the shared Auth callback by omitting OAuth continuation fields when there is no signed authorization request.

## 0.8.0

### Minor Changes

- 2aa75e9: Allow React sign-in steps to use a custom `signInPath`. The default remains `/sign-in`.

## 0.7.0

### Minor Changes

- 33a42c9: Standardize standalone auth components across React and Effect UI HTML. Update imports to the new subpaths and exports:

  | Old subpath                       | New subpath                       | New export                     |
  | --------------------------------- | --------------------------------- | ------------------------------ |
  | `password-field`                  | `password-input`                  | `PasswordInput`                |
  | `organization-members`            | `organization-members-table`      | `OrganizationMembersTable`     |
  | `organization-invitations`        | `organization-invitations-table`  | `OrganizationInvitationsTable` |
  | `organization-member-invite`      | `organization-member-invite-form` | `OrganizationMemberInviteForm` |
  | `organization-member-role-editor` | `organization-member-role-form`   | `OrganizationMemberRoleForm`   |

  Append `/react` or `/html` as before. In React, pass `name`, `label`, and `autoComplete` directly to `PasswordInput` instead of binding an Effect Form field. Pass `onRecoveryRequested` to handle password recovery.

  Use `ApiKeysTable` and `ApiKeyForm` to build custom API key workflows. `UserButton` and `OrganizationSwitcher` still provide built-in API key management. The SDK no longer directly depends on `@lucas-barake/effect-form-react` or `@effect/atom-react`, and requires `@krak-stack/registry` 0.11.10 or later.

  Use `OrganizationSecuritySettings` from `organization-security-settings/react` or `organization-security-settings/html` to manage organization SSO outside the switcher.

## 0.6.3

### Patch Changes

- a5763d5: Import shared access helpers directly from `@krak-stack/registry/access` and use `AccessTable` from `@krak-stack/registry/access/table/react` or `/html` instead of Auth’s former `ProjectAccessMatrix`. Auth still resolves verified sessions and effective API-key grants.

## 0.6.2

### Patch Changes

- Keep the “Last used” sign-in button bordered in dark mode. Align the Back and Forgot password link styles across React and Effect HTML, and retain horizontal padding for Effect HTML buttons.

## 0.6.1

### Patch Changes

- Deduplicate organization switcher options and polish the organization and account menus in Effect UI.

  Use Auth's EffectCN primitives directly so HTML components no longer require Registry's removed `effectcn/form` export.

## 0.6.0

### Minor Changes

- d7ed3d8: Add Effect UI HTML entry points for the member guard, organization switcher, account menu, admin user and organization tables, and admin organization form. `KrakstackAuthRequired` is also available from `@krak-stack/auth/auth-provider/html`.

  The HTML account menu opens account, security, API-key, and admin settings in place. The HTML organization switcher also supports editing member roles, managing API keys, and removing an SSO connection.

- 37f69e8: Replace `/components` and `/access/matrix` with feature-specific `/react` imports. Sign-in, email verification, reset password, and two-factor verification each have a separate import. Read session state through `useKrakstackAuth()` from `/auth-provider/react` instead of importing auth atoms. Use `/oauth/authorization` for the OAuth authorization query helper and the package root for `resolveSignIn` and `assetUrl`. Add Effect UI HTML views for the project access matrix, permission guard, password field, email verification, and organization access screen. Effect 4.2 or newer is required.

  Remove the standalone `ForgotPassword` entry points. Use `ResetPassword` without a token to request a reset link, and redirect existing `/forgot-password` routes to `/reset-password`.

## 0.5.1

### Patch Changes

- Keep the chosen return URL after signing in. The sign-in form no longer applies its fallback redirect while the destination page is loading.

## 0.5.0

### Minor Changes

- Export `OrganizationAccessRequired` for apps with their own access checks. The shared screen shows the signed-in email and supports switching accounts.

### Patch Changes

- Use `login_hint` for email prefilling in auth links and prompt signed-in users to switch accounts when the hint differs from their verified email. Continue accepting legacy `email` links.
- 932f6df: Show verified SSO domains in a status card instead of an empty dropdown. DNS setup and verification remain available for unverified domains.

## 0.4.4

### Patch Changes

- Let users choose their organization on MCP OAuth consent screens. The connection stays bound to the chosen organization without switching the browser session's active organization.

  Export `IdentityApiGroup` and `getCurrentIdentity` so consuming apps can return the full current user and organization records through REST and MCP without exposing the auth proxy or credentials. Identity uses `AuthMiddleware` and `ActorRequired({ allowNoOrganization: true })`. When no organization is active, the response has `organization: null`.

## 0.4.3

### Patch Changes

- Resolve cookie sessions fresh for each API request so an organization switch is visible immediately. Reuse the lookup within a single request.

## 0.4.2

### Patch Changes

- Show the available post-email sign-in choices whether or not company SSO is available. Put the last-used choice first and highlight it without selecting it or sending an email code. Google remains available at the initial step and stays available after email entry when password and email code are disabled.

## 0.4.1

### Patch Changes

- `<Signin />` automatically discovers company SSO after email entry and shows the button when a verified, enabled connection is available. English and French labels are built in; existing custom labels still work. When password and email-code sign-in are disabled, Google remains available alongside company SSO if enabled for the project.

## 0.4.0

### Minor Changes

- 0f8d256: Add typed organization-managed OIDC settings, domain discovery, verification, enable/disable and removal endpoints. The opt-in SSO sign-in button resolves the organization's connection dynamically from an email domain or organization slug.

  Show organization SSO settings directly in the organization switcher’s Security dialog for owners and admins. No app-specific panel is required.

  Keep the Callback URL section open or closed as selected when toggling SSO.

### Patch Changes

- c9a1e7b: Allow verified organization SSO settings to omit the DNS challenge token. Domain verification now uses Better Auth's built-in challenge lifecycle instead of custom provider token storage.

## 0.3.3

### Patch Changes

- 3a84c4a: Add optional trigger variants, sizes, classes and non-interactive badges to UserButton and OrganizationSwitcher. Expose grouped presentation classes for menus, dialogs, forms, nested selects and tables, forwarding scope through portals without changing authentication, requests or actions. Require KrakStack registry 0.10.2 or later in the 0.10 release line for table, brand and field popup hooks, and update the SDK's development dependency and peer range to match.

## 0.3.2

### Patch Changes

- Add English and French default messages to OAuthConsent, selected from the auth provider locale. Make messages optional and support partial overrides while preserving default labels for built-in permissions.

## 0.3.1

### Patch Changes

- 782d4f6: Add `AuthService.users.listUsersByEmails` for trusted batch lookup by primary email. Return users with their saved locale and a list of missing emails. Match emails case-insensitively, trim whitespace, and deduplicate results in request order.

## 0.3.0

### Minor Changes

- cc882d8: Add shared OAuth consent and signed-query continuation components, MCP resource discovery and challenges, and resource-bound OAuth authentication with organization membership checks. Preserve API-key authentication and default OAuth API access to read-only methods.

  Present translated consent permissions and require delegated write scope for exposed mutation methods without elevating the user's existing permissions.

## 0.2.32

### Patch Changes

- Require published Registry `0.1.61` or later for signed webhook-ID deduplication and the shared delivery table. Remove local Registry archive dependencies.
- Remove empty project-notice padding beneath user and organization menu headers.
- b497b8f: Require onDeleteUser when calling AuthMiddleware.layer. Projects provide their SQL cleanup callback; the middleware reads signing configuration, mounts the endpoint, and uses registry WebhooksReceiver for transactional deduplication. No separate auth-webhook service is needed. The layer now requires SQL; the former bare-auth-layer argument must be passed as authLayer in the options object.
- Temporarily hide account and organization deletion controls and dialogs in production builds, including admin organization deletion. Development builds retain these controls. Backend deletion authorization and cleanup remain unchanged.
- a46fb60: Add owner-confirmed organization deletion to the organization switcher and validated `organization.deletion_requested` cleanup webhooks, routed through the required `onDeleteOrganization` callback alongside `onDeleteUser`. Account deletion lists blocking organizations without deleting them. Unshared personal organizations are cleaned up with account deletion; standalone deletion remains protected.
- a46fb60: Use Registry's signed webhook-id for receiver deduplication and remove requestId and version from Auth webhook data. Requires the matching Registry signature protocol update on both sender and receiver.

## 0.2.31

### Patch Changes

- Preserve shared table column filters through admin user and organization query state and HTTP requests. Validate endpoint-specific fields and filter kinds, apply parameterized predicates before pagination and counting, and retain project scope. Configure typed boolean/date and organization-type controls; hide preview-only relationship filters until full option catalogs are available. Require registry 0.1.58 or later for the shared filter and menu updates.

## 0.2.30

### Patch Changes

- Upgrade Effect dependencies to 4.1.0 for compatibility with the registry crypto migration.

## 0.2.29

### Patch Changes

- Keep email-code send history in memory for the current sign-in attempt instead of local storage, so resend cooldowns do not carry across login/logout. Switching between password and email code reuses an unexpired code and preserves its countdown without sending duplicate emails. Track cooldowns separately for each email address, allow explicit resends after 60 seconds, and send a fresh code when the previous one has expired. Refreshing the email-code page starts a new countdown without automatically sending another email. Disable resend while a request is pending.

## 0.2.28

### Patch Changes

- Wait for authoritative session revalidation before navigating after password, email-code, email-verification, and two-factor authentication. This prevents host route guards from reading a cached anonymous session and sending a successful first login back to sign-in.

## 0.2.27

### Patch Changes

- 8254748: Include trusted OpenTelemetry user.full_name and user.email annotations for cookie sessions and user-owned API keys. Preserve effective-user attribution during impersonation and clear inherited profile fields for anonymous and organization-owned credentials.

## 0.2.26

### Patch Changes

- Automatically synchronize the signed-in user's preferred locale from the existing KrakstackProvider context through KrakstackAuthProvider. Existing consumers need only update the SDK version after the auth server has been deployed with locale support; no selector wrapper, provider prop, or consumer database migration is required. Skip synchronization during impersonation, preserve optimistic session updates with rollback, and expose optional onLocaleSyncError handling. The current interface locale is authoritative, including on provider mount and after a page reload.

## 0.2.25

### Patch Changes

- Require `@krak-stack/registry` version `^0.1.52` for the coordinated audit attribution and telemetry integration.

- Actor authorization adds standard `user.roles` from the current organization membership for historical audit snapshots, without confusing global roles or organization API keys with human members. Auth emits IDs and roles only, not names/photos. Clear inherited profile/role annotations alongside other auth attribution. Audit display names/photos are resolved dynamically from current organization membership.

  Separate the responsible principal (`app.actor.type/id`, user or organization) from authentication (`app.auth.method`, session or api_key) and API-key record identity (`app.auth.credential.id`). Replace inherited authentication annotations together with actor annotations; never emit credentials or session tokens.

  Emit `app.auth.impersonator.id` from a verified session's `impersonatedBy`, preserving the effective user's actor ID. Keep organization impersonation route restrictions unchanged and clear stale impersonator annotations for ordinary or anonymous requests.

- 32213bb: Add verified actor type/ID and API-key owner type/ID to AuthMiddleware log and span annotations, preserving existing user and organization attribution. Distinguish API-key principals from their owners without emitting credentials or changing the authentication model. This enables audit recording through inherited telemetry context; MCP and AI context remain integration-owned.

  Replace the complete auth-owned annotation set so organization keys cannot inherit stale user IDs and users cannot inherit API-key owners. Preserve unrelated annotations and restore scoped log/child-span context after the handler. Clear stale fields on the already-created current span using empty strings because the tracer interface does not expose attribute removal.

  Provide the same optional authentication and attribution for plain HttpRouter routes through AuthMiddleware.routerLayer, with optional exact-path scoping. Anonymous requests clear inherited attribution; auth service failures remain explicit. ActorRequired continues to own project authorization and CurrentActor without reconstructing telemetry attribution.

## 0.2.24

### Patch Changes

- Improve the sign-in flow by moving email-code/password switching into the alternative options below the primary action. Replace the inline email-change link with a Back control so users can return to the initial screen and choose Google. Persist successful code-send timestamps in local storage to preserve the resend cooldown across method switches and reloads, and reuse unexpired codes instead of sending duplicate emails when switching back to email code.

## 0.2.23

### Patch Changes

- Add a reusable Effect Form `PasswordField` with optional recovery for existing-password prompts. Password sign-in sends recovery email for the entered address before opening the confirmation page, while account revocation, password changes, and two-factor settings send recovery email inline. Share request state, resend cooldowns, and confirmation controls across public recovery and account settings without adding router dependencies to the shared flow.

  Preserve recovery confirmation across refreshes without resending email, accept plain and JSON-quoted confirmation timestamps, retain OAuth and return-destination context, and clear browser session cookies after a successful password reset. Include English and French recovery messages and regression coverage for OTP-only accounts, token reuse, and session revocation.

  Use link-style Back controls above nested account-security and API-key dialog headings. Keep the active security page visible through the closing animation and reset nested state only after the dialog finishes closing, preventing the default page from flashing.

  Use the registry's built-in list columns for organization and project memberships and user, organization, and admin API-key permissions, replacing custom list-summary cell renderers.

  Show the account's sign-in email as its default, read-only primary contact email. Preserve it when saving contact details and exclude duplicate copies from the editable contact-email list.

## 0.2.22

### Patch Changes

- Update the KrakStack registry development dependency and minimum peer requirement to `0.1.48` for corrected image previews, full-width image inputs, file metadata, and non-overlapping replace/delete actions. Use compact, consistently sized icon and logo previews in account and organization forms without changing suggested upload resolutions.

## 0.2.21

### Patch Changes

- Reload the current page after impersonation instead of navigating to `/` or refreshing the previous user's mounted guards. This clears stale router and organization query state when switching identities while preserving the current URL.

  Update the SDK's KrakStack registry development dependency and minimum peer requirement to `0.1.44`.
