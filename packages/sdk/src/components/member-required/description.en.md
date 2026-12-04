---
slug: member-required
path: /docs/member-required
title: MemberRequired
description: Show protected content only to members of a specific organization.
order: 109
locale: en
section: components
type: reference
---

# MemberRequired

Pass the required `organizationId`. The guard shows React children or the Effect HTML `content` slot after the server confirms membership. If a signed-in visitor has a pending invitation, the guard offers to accept it.

In Effect HTML, place the guard inside `KrakstackAuthProvider` with session loading enabled. The guard supplies its membership query and invitation command; use `provideAuth` to supply the provider’s layers.

The guard controls rendering only. Check membership on the server before returning private data or accepting mutations.
