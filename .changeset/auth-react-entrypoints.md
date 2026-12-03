---
"@krak-stack/auth": minor
---

Replace `/components` and `/access/matrix` with feature-specific `/react` imports. Sign-in, email verification, reset password, and two-factor verification each have a separate import. Read session state through `useKrakstackAuth()` from `/auth-provider/react` instead of importing auth atoms. Use `/oauth/authorization` for the OAuth authorization query helper and the package root for `resolveSignIn` and `assetUrl`. Add Effect UI HTML views for the project access matrix, permission guard, password field, email verification, and organization access screen. Effect 4.2 or newer is required.

Remove the standalone `ForgotPassword` entry points. Use `ResetPassword` without a token to request a reset link, and redirect existing `/forgot-password` routes to `/reset-password`.
