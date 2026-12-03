import { SigninLive, type SigninPageProps } from "@krak-stack/auth/signin/html";
import type { Html } from "effect/ui/html";

// The host owns session refresh and navigation.
export const signInPage = <Msg>(
  h: Html.H<Msg>,
  props: SigninPageProps,
  navigate: (href: string, authenticated: boolean) => Msg,
) =>
  SigninLive(h, {
    props,
    onEmit: {
      Navigate: ({ href, authenticated }) => navigate(href, authenticated),
      StepChanged: () => undefined,
    },
  });
