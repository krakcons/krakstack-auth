import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Redacted } from "effect";
import { AsyncResult } from "effect/reactivity";
import {
  AuthProviderState,
  GetAuthSession,
  type AuthProviderSharedState,
} from "../auth-provider/index.js";
import { selfServiceIdentity, selfServiceProvider, type SelfServiceProps } from "./self-service.js";
import { resolveUserButtonLocale } from "./messages.js";

export const selfServiceReads = {
  auth: { owner: AuthProviderState, optional: true },
  locale: krakstackLocaleRead,
} as const;

export const selfServiceQueries = {
  session: {
    query: GetAuthSession,
    args: ({
      props,
      reads,
    }: {
      props: SelfServiceProps;
      reads: { auth?: AuthProviderSharedState };
    }) =>
      globalThis.window && !selfServiceProvider(props, reads.auth)
        ? { baseUrl: props.baseUrl ?? reads.auth?.baseUrl }
        : undefined,
    restore: false,
    dropPrevious: true,
  },
} as const;

export const selfServiceHtmlIdentity = (
  props: SelfServiceProps,
  reads: { auth?: AuthProviderSharedState; locale?: { locale: string } },
  result: AuthProviderSharedState["session"],
) => {
  const provider = selfServiceProvider(props, reads.auth);
  const baseUrl = props.baseUrl ?? reads.auth?.baseUrl;
  const session = AsyncResult.getOrElse(
    AsyncResult.map(provider?.session ?? result, Redacted.value),
    () => null,
  );
  const identity = selfServiceIdentity(session, baseUrl);
  if (!identity) return null;
  return {
    ...identity,
    baseUrl,
    locale: resolveUserButtonLocale(props.locale ?? reads.auth?.locale ?? reads.locale?.locale),
    messages: props.messages,
    googleEnabled:
      (provider && AsyncResult.getOrElse(provider.config, () => null)?.authOptions.google) ?? true,
  };
};
