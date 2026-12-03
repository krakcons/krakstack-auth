import { useRouterState } from "@tanstack/react-router";
import { Effect, Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, Query, UiSchema, View } from "effect/ui";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";

import { authHttpClient } from "../auth-client-api.js";
import { notifyAuthChange } from "./events.js";
import {
  FullAuthOrganization,
  type GetSessionResponse,
} from "../../auth/schema.js";
import type { ExtraProjectPublicConfig } from "../../extra/schema.js";
import type {
  ProjectAccessCatalog,
  ProjectAccessLabelCatalog,
} from "../../access.js";
import { parseRoleList } from "../../roles.js";
import { hasPermission } from "../has-permission/index.js";
import { useModel } from "@krak-stack/registry/effect-ui-adapter/react";
import {
  type AuthProviderModel,
  AuthProviderMessage,
  authProviderBehaviours,
  authProviderLayers,
  authProviderOptions,
  resolveKrakstackAuthLocale,
  resolveProjectConfigState,
  KrakstackAuthUnavailableError,
} from "./index.js";
import type { AuthProviderProps } from "./schema.js";

export {
  resolveKrakstackAuthLocale,
  resolveProjectConfigState,
  KrakstackAuthUnavailableError,
} from "./index.js";

export type KrakstackAuthLocale = "en" | "fr";
export type KrakstackAuthStatus = "loading" | "ready" | "degraded" | "error";

export type KrakstackAuthProviderProps = typeof AuthProviderProps.Type & {
  children: ReactNode;
  access?: ProjectAccessCatalog | undefined;
  accessLabels?: ProjectAccessLabelCatalog | undefined;
  onLocaleSyncError?: ((cause: typeof Schema.Unknown.Type) => void) | undefined;
};

export type KrakstackAuthContextValue = {
  locale: KrakstackAuthLocale;
  baseUrl?: string | undefined;
  projectId?: string | null | undefined;
  status: KrakstackAuthStatus;
  error: KrakstackAuthUnavailableError | null;
  projectConfig: ExtraProjectPublicConfig | null;
  access: ProjectAccessCatalog | null;
  accessLabels: ProjectAccessLabelCatalog | null;
  sessionResult: AuthSessionResult;
  model: AuthProviderModel;
  send: (message: AuthProviderMessage) => void;
  refreshSession: () => void;
};

type AuthSessionResult = AsyncResult.AsyncResult<GetSessionResponse, unknown>;

const AuthModel = Component.define(authProviderOptions)
  .make({
    ...authProviderBehaviours,
    view: () => View.text(""),
  })
  .pipe(Component.provide(authProviderLayers));

const useAuthQueries = (props: typeof AuthProviderProps.Type) => {
  const { model, send } = useModel(AuthModel, props);
  const refreshSession = useCallback(
    () => send(AuthProviderMessage.RefreshSession()),
    [send],
  );
  const sessionResult = useMemo(
    () => AsyncResult.map(model.session, Redacted.value),
    [model.session],
  );
  const config = useMemo(
    () => resolveProjectConfigState(model.config),
    [model.config],
  );
  return { model, send, sessionResult, refreshSession, ...config };
};

const KrakstackAuthContext = createContext<KrakstackAuthContextValue | null>(
  null,
);

const PROJECT_CONTEXT_COOKIE = "krakstack-auth.project_context";
const setProjectContextCookie = (projectId: string | null | undefined) => {
  if (!globalThis.document) return;

  const secure =
    globalThis.window.location.protocol === "https:" ? "; Secure" : "";
  if (!projectId) {
    document.cookie = `${PROJECT_CONTEXT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    return;
  }

  document.cookie = `${PROJECT_CONTEXT_COOKIE}=${encodeURIComponent(projectId)}; Path=/; Max-Age=600; SameSite=Lax${secure}`;
};

const getSearchParam = (searchString: string, key: string) => {
  if (!searchString) return null;

  return new URLSearchParams(searchString).get(key);
};

const getBrowserAuthHost = () => globalThis.window?.location.host ?? null;

const getRedirectHost = (searchString: string) => {
  if (!searchString) return null;

  const search = new URLSearchParams(searchString);
  const target =
    search.get("callbackURL") ??
    search.get("redirect") ??
    search.get("redirectTo") ??
    search.get("returnTo") ??
    search.get("redirect_uri");
  if (!target) return null;

  try {
    return new URL(target).host;
  } catch {
    return null;
  }
};

export const KrakstackAuthProvider = (props: KrakstackAuthProviderProps) => (
  <AuthProviderView
    {...props}
    publishProjectContext={setProjectContextCookie}
  />
);

export function AuthProviderView({
  children,
  baseUrl,
  projectId,
  locale: explicitLocale,
  clientId,
  host,
  rootHost,
  enabled,
  loadConfig,
  access,
  accessLabels,
  onLocaleSyncError,
  publishProjectContext,
}: KrakstackAuthProviderProps & {
  publishProjectContext: (projectId: string | null | undefined) => void;
}) {
  const providerLocale = useKrakstackLocale();
  const locale = explicitLocale ?? resolveKrakstackAuthLocale(providerLocale);
  const searchString = useRouterState({
    select: (state) => state.location.searchStr,
  });
  const resolvedProjectId =
    projectId ?? getSearchParam(searchString, "projectId");
  const {
    model,
    send,
    sessionResult,
    refreshSession,
    status,
    error,
    projectConfig,
  } = useAuthQueries({
    baseUrl,
    locale,
    projectId: resolvedProjectId,
    clientId:
      clientId ?? getSearchParam(searchString, "client_id") ?? undefined,
    host: host ?? getBrowserAuthHost() ?? undefined,
    rootHost: rootHost ?? getRedirectHost(searchString) ?? undefined,
    enabled,
    loadConfig,
  });
  const lastLocaleSyncKey = useRef<string | null>(null);
  const wasAuthenticated = useRef(false);

  useEffect(() => {
    if (!AsyncResult.isSuccess(sessionResult) || sessionResult.waiting) return;
    const session = sessionResult.value;
    if (
      !session ||
      session.session.impersonatedBy ||
      session.session.impersonatedByOrganizationId
    ) {
      lastLocaleSyncKey.current = null;
      return;
    }
    const key = `${session.user.id}:${locale}`;
    if (lastLocaleSyncKey.current === key) return;
    // Keep the key through optimistic updates and rollback to avoid retry loops.
    lastLocaleSyncKey.current = key;
    if (session.user.locale === locale) return;
    void Effect.runPromise(
      authHttpClient(baseUrl, () => locale).pipe(
        Effect.flatMap((client) =>
          client.auth.updateUser({ payload: { locale } }),
        ),
        Effect.tap(() => Effect.sync(notifyAuthChange)),
      ),
    ).catch((cause) => {
      console.error("Failed to sync account language", cause);
      onLocaleSyncError?.(cause);
    });
  }, [baseUrl, locale, sessionResult, onLocaleSyncError]);

  useEffect(() => {
    if (!AsyncResult.isSuccess(sessionResult) || sessionResult.waiting) return;
    if (sessionResult.value) {
      wasAuthenticated.current = true;
    } else if (wasAuthenticated.current) {
      // Reset route guards and all nested registries after cross-project logout.
      wasAuthenticated.current = false;
      window.location.reload();
    }
  }, [sessionResult]);

  useEffect(() => {
    publishProjectContext(resolvedProjectId);
  }, [publishProjectContext, resolvedProjectId]);

  const value = useMemo(
    () => ({
      baseUrl,
      locale,
      projectId: resolvedProjectId,
      status,
      error,
      projectConfig,
      access: access ?? null,
      accessLabels: accessLabels ?? null,
      sessionResult,
      model,
      send,
      refreshSession,
    }),
    [
      baseUrl,
      locale,
      resolvedProjectId,
      status,
      error,
      projectConfig,
      access,
      accessLabels,
      sessionResult,
      model,
      send,
      refreshSession,
    ],
  );

  return (
    <KrakstackAuthContext.Provider value={value}>
      {children}
    </KrakstackAuthContext.Provider>
  );
}

export const useKrakstackAuth = () => useContext(KrakstackAuthContext);

export const useStandaloneAuth = (
  baseUrl: string | undefined,
  search: string,
) =>
  useAuthQueries({
    baseUrl,
    projectId: getSearchParam(search, "projectId"),
    clientId: getSearchParam(search, "client_id") ?? undefined,
    host: getBrowserAuthHost() ?? undefined,
    rootHost: getRedirectHost(search) ?? undefined,
  });

export const useKrakstackAuthProjectConfig = () =>
  useKrakstackAuth()?.projectConfig ?? null;

export type KrakstackAuthRequiredProps = {
  children: ReactNode;
  fallback?: ReactNode | undefined;
};

export const KrakstackAuthRequired = ({
  children,
  fallback = null,
}: KrakstackAuthRequiredProps) => {
  const auth = useKrakstackAuth();
  if (!auth) {
    throw new Error(
      "KrakstackAuthProvider is required to use KrakstackAuthRequired.",
    );
  }
  if (auth.status === "loading") return fallback;
  if (auth.status === "error") throw auth.error;
  return children;
};

const OrganizationArgs = Schema.Struct({
  baseUrl: Schema.optional(Schema.String),
  organizationId: Schema.optional(Schema.String),
}).annotate({ identifier: "AuthPermissionOrganizationArgs" });
const PermissionOrganization = Schema.NullOr(FullAuthOrganization);
class GetPermissionOrganization extends Query.Service<GetPermissionOrganization>()(
  "auth/GetPermissionOrganization",
  {
    args: OrganizationArgs.fields,
    success: PermissionOrganization,
    error: Schema.Defect(),
    staleTime: "1 minute",
  },
) {
  static live = this.toLayer(({ baseUrl, organizationId }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.auth.organizationGetFull({ query: { organizationId } }),
      ),
    ),
  );
}
const PermissionOrganizationResult = AsyncResult.Schema({
  success: PermissionOrganization,
  error: Schema.Defect(),
});
const PermissionMessage = UiSchema.TaggedEnum({
  OrganizationChanged: { result: PermissionOrganizationResult },
});
const PermissionModel = Component.define({
  name: "AuthPermissionOrganization",
  props: OrganizationArgs,
  model: PermissionOrganizationResult,
  message: PermissionMessage,
  restore: false,
  queries: {
    organization: {
      query: GetPermissionOrganization,
      args: ({ props }) =>
        props.organizationId === undefined ? undefined : props,
      onChange: (result) => PermissionMessage.OrganizationChanged({ result }),
      dropPrevious: true,
    },
  },
})
  .make({
    init: () => AsyncResult.initial(),
    update: (_, { result }) => result,
    view: () => View.text(""),
  })
  .pipe(Component.provide(GetPermissionOrganization.live));

export const usePermissions = () => {
  const auth = useKrakstackAuth();
  if (!auth) {
    throw new Error("KrakstackAuthProvider is required to use permissions.");
  }

  const { sessionResult } = auth;
  const session = AsyncResult.getOrElse(sessionResult, () => null);
  const organizationId = session?.session.activeOrganizationId ?? undefined;
  const { model: activeOrganizationResult } = useModel(PermissionModel, {
    baseUrl: auth.baseUrl,
    organizationId,
  });
  const activeOrganization = AsyncResult.getOrElse(
    activeOrganizationResult,
    () => null,
  );
  const memberRole =
    organizationId !== undefined && activeOrganization?.id === organizationId
      ? activeOrganization.members.find(
          (member) => member.userId === session?.user.id,
        )?.role
      : undefined;
  const actions = new Set<string>();

  if (auth.access) {
    for (const role of parseRoleList(memberRole)) {
      for (const action of auth.access.roles[role] ?? []) actions.add(action);
    }
  }

  return {
    loading:
      sessionResult._tag === "Initial" ||
      sessionResult.waiting ||
      (organizationId !== undefined &&
        (activeOrganizationResult._tag === "Initial" ||
          activeOrganizationResult.waiting)),
    permissions: auth.access
      ? new Set(
          Array.from(actions, (action) => `${auth.access?.project}:${action}`),
        )
      : new Set<string>(),
    can: (action: string) => hasPermission(actions, action),
    canAll: (required: ReadonlyArray<string>) =>
      required.every((action) => actions.has(action)),
    canAny: (required: ReadonlyArray<string>) =>
      required.some((action) => actions.has(action)),
  };
};
