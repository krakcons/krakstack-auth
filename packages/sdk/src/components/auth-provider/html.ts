import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import {
  authProviderBehaviours,
  authProviderOptions,
  authProviderShares,
  authProviderLayers,
  resolveKrakstackAuthLocale,
} from "./index.js";

export {
  AuthProviderMessage,
  AuthProviderState,
  authProviderLayers,
  GetActiveAuthOrganization,
  GetAuthInvitations,
  GetAuthOrganizations,
  GetAuthProjectConfig,
  GetAuthSession,
  refreshAuthSession,
  RefreshSession,
  SignOut,
} from "./index.js";
export { AuthProviderProps } from "./schema.js";

export const KrakstackAuthProvider = Html.component({
  ...authProviderOptions,
  reads: { localeConfig: krakstackLocaleRead },
  shares: {
    ...authProviderShares,
    value: (context) => ({
      ...authProviderShares.value(context),
      locale:
        context.props.locale ??
        resolveKrakstackAuthLocale(context.reads.localeConfig?.locale),
    }),
  },
}).make(authProviderBehaviours);

export const provideAuth = Component.provide(authProviderLayers);
