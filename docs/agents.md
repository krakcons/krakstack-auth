# Agent references

For SDK components that support React and Effect UI HTML, follow KrakStack’s
[multi-platform component style guide](https://github.com/krakcons/krakstack/blob/main/docs/multi-platform-component-style.md).
If the site checkout is available locally, read
`~/Projects/krakstack-site/docs/multi-platform-component-style.md`.

In Auth, keep each component under `packages/sdk/src/components/`. Share its
Effect schemas and behavior, keep renderer-specific markup separate, and place
matching React and HTML previews, usage snippets, and English and French
descriptions beside the implementation. Document npm installation for these
SDK components; they are not shadcn source-install items.

Keep descriptions as plain Markdown with localized metadata in a neighboring
`registry-item.json` (use the same prefix as a named description). These files
are only for the docs build; do not add them to a shadcn catalog.

Use `onSubmit` in React and the `Submit` event in Effect UI HTML for reusable
forms. If a form owns persistence, notify the host only after a successful
write. The host owns dialogs, navigation, and Back or Cancel controls.
