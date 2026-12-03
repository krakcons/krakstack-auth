import {
  VerifyEmailLive,
  type VerifyEmailProps,
} from "@krak-stack/auth/verify-email/html";
import type { Html } from "effect/ui/html";

// Refresh the host's session and navigate when it handles the verified message.
export const verificationPage = <Msg>(
  h: Html.H<Msg>,
  props: VerifyEmailProps,
  verified: Msg,
) =>
  VerifyEmailLive(h, {
    props,
    onEmit: { Verified: () => verified },
  });
