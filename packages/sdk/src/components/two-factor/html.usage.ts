import {
  TwoFactorLive,
  type TwoFactorPageProps,
} from "@krak-stack/auth/two-factor/html";
import type { Html } from "effect/ui/html";

// The host handles session refresh and navigation after verification.
export const twoFactorPage = <Msg>(
  h: Html.H<Msg>,
  props: TwoFactorPageProps,
  authenticated: (redirectTo: string) => Msg,
) =>
  TwoFactorLive(h, {
    props,
    onEmit: { Authenticated: ({ redirectTo }) => authenticated(redirectTo) },
  });
