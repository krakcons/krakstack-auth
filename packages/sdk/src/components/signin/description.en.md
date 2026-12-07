---
slug: signin
path: /docs/signin
title: Signin
description: Render the SDK’s sign-in form in an application-owned route.
order: 102
locale: en
section: components
type: reference
---

# Signin

Mount `Signin` on your `/sign-in` route. It shows the sign-in methods enabled for the project. Pass `sso` to offer organization SSO discovery and use `defaultRedirectTo` to set the fallback destination after sign-in.

For a custom React sign-in page, pass its route as `signInPath` (for example, `/organization/login`). Password, email code and Back steps use this path. It defaults to `/sign-in` and is independent of `defaultRedirectTo`.

See [Auth pages](/docs/auth-pages) for provider and route setup.
