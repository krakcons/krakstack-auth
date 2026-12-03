import {
  ResetPasswordLive,
  type PasswordResetPageProps,
} from "@krak-stack/auth/reset-password/html";
import type { Html } from "effect/ui/html";

// Supply a redacted token to set a new password; omit it to request a link.
// Pass a confirmation from your route to restore an existing resend countdown.
export const resetPasswordPage = <Msg>(
  h: Html.H<Msg>,
  props: PasswordResetPageProps,
  completed: Msg,
) => ResetPasswordLive(h, { props, onEmit: () => completed });
