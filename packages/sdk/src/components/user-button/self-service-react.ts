import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { AsyncResult } from "effect/reactivity";
import { useAuth, useSession } from "../auth-provider/react.js";
import { resolveUserButtonLocale } from "./messages.js";
import { selfServiceIdentity, type SelfServiceProps } from "./self-service.js";

export const useSelfServiceIdentity = (props: SelfServiceProps) => {
  const auth = useAuth();
  const baseUrl = props.baseUrl ?? auth?.baseUrl;
  const locale = resolveUserButtonLocale(useKrakstackLocale(props.locale ?? auth?.locale));
  const session = AsyncResult.getOrElse(useSession(baseUrl), () => null);
  const identity = selfServiceIdentity(session, baseUrl);
  if (!identity) return null;
  return {
    ...identity,
    baseUrl,
    locale,
    messages: props.messages,
    googleEnabled:
      (baseUrl === auth?.baseUrl ? auth?.projectConfig?.authOptions.google : undefined) ?? true,
  };
};
