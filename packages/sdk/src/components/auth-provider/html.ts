import { Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import {
  authProviderBehaviours,
  authProviderOptions,
  authProviderShares,
  authProviderLayers,
  AuthProviderState,
  requireProjectConfig,
  resolveKrakstackAuthLocale,
  resolveProjectConfigState,
} from "./index.js";
import { AuthProviderHtmlProps, AuthRequiredPropsSchema } from "./schema.js";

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
export { AuthProviderHtmlProps, AuthProviderProps } from "./schema.js";

export const KrakstackAuthProvider = Html.component({
  ...authProviderOptions,
  props: AuthProviderHtmlProps,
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

export const KrakstackAuthRequired = Html.component({
  name: "KrakstackAuthRequired",
  props: AuthRequiredPropsSchema,
  model: Schema.Null,
  message: Schema.Never,
  slots: ["content", "fallback"],
  reads: { auth: { owner: AuthProviderState, optional: true } },
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) => {
    const auth = h.reads.auth;
    if (!auth) {
      throw new Error(
        "KrakstackAuthProvider is required to use KrakstackAuthRequired.",
      );
    }
    return requireProjectConfig(resolveProjectConfigState(auth.config))
      ? h.slots.content
      : h.slots.fallback;
  },
});
