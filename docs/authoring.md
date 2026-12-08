# Documentation authoring

Add paired English and French Markdown files at
`public/content/<locale>/<slug>.md`. The path determines the slug. Use
`introduction.md` for the `/docs` landing page.

```yaml
---
title: Example
description: One sentence used in navigation, search, and page metadata.
section: start
order: 10
legacySlugs: [old-example]
---
```

Write SDK component pages beside their implementations as `description.en.md`
and `description.fr.md`. These source files also declare a `slug`. The
`docs:build` script copies them into the indexed Markdown catalog and records
their source paths so the site can attach the matching React and Effect UI HTML
previews. Both `bun run dev` and `bun run build` run this step.

Use H2 and H3 headings with unique text. The renderer supplies the visible
article title. Use canonical `/docs/...` links, and preserve renamed paths with
`legacySlugs`. Keep code identifiers, routes, and environment variables
unchanged in French.

The app registers `DocsApiGroup` on `FrontendApi` and exposes it through
Scalar at `/api/docs`. The page loader reads from the same Docs service
directly and handles missing pages and legacy redirects.

```bash
bun run docs:build
bun --bun vitest run src/lib/docs.test.ts
```
