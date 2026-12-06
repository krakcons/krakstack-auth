---
"@krak-stack/auth": patch
---

Import shared access helpers directly from `@krak-stack/registry/access` and use `AccessTable` from `@krak-stack/registry/access/table/react` or `/html` instead of Auth’s former `ProjectAccessMatrix`. Auth still resolves verified sessions and effective API-key grants.
