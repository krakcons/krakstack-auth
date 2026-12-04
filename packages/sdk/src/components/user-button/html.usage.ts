import { UserButtonLive as UserButton } from "@krak-stack/auth/user-button/html";
import type { Html } from "effect/ui/html";

// Render inside KrakstackAuthProvider. Settings open in the account menu;
// your app handles navigation after sign-out or impersonation.
export const accountMenu = <Msg>(
  h: Html.H<Msg>,
  navigate: (href: string) => Msg,
  reload: () => Msg,
) =>
  UserButton(h, {
    props: { signOutRedirect: "/" },
    onEmit: {
      DialogChanged: () => undefined,
      SignedOut: ({ href }) => navigate(href),
      ImpersonationStopped: () => reload(),
    },
  });
