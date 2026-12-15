# ApiKeyForm

Pass `scope` and `ownerId` to target an authorized user or organization. Omit `keyData` to create a key; pass an existing key summary to edit it.

React calls `onSubmit` and Effect UI HTML emits `Submit` after a successful write. The payload includes a redacted `secret` only on creation. Reveal it once, then discard it without logging or persisting it.

Install with `bun add @krak-stack/auth`.
