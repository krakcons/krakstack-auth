import {
  OAuthConsentLive,
  readConsentAuthorization,
} from "@krak-stack/auth/oauth-consent/html";
import { Redacted } from "effect";
import type { Html } from "effect/ui/html";

export const consentPage = <Msg>(
  h: Html.H<Msg>,
  search: string,
  navigate: (url: string) => Msg,
) =>
  OAuthConsentLive(h, {
    props: { authorization: readConsentAuthorization(search) },
    onEmit: { Navigate: ({ url }) => navigate(Redacted.value(url)) },
  });
