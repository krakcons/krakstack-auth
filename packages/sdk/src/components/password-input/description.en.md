# PasswordInput

Use `current-password` for sign-in and `new-password` when creating or changing a password. Both renderers participate in native forms and associate labels and errors with the input.

An optional recovery action is available for current passwords only. In React, provide `onRecoveryRequested`; in Effect UI, handle the `RecoveryRequested` event. Keep submission and recovery behavior in the host. The HTML component does not store the password in its model or send it in an Effect UI message.
