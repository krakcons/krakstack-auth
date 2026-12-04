import { Cause, Effect, Layer, Option, Redacted, Schema, Stream } from "effect";
import { HttpClientError } from "effect/http";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, Query, Subscription, UiSchema } from "effect/ui";
import {
  AuthOrganization,
  AuthInvitation,
  AuthUnauthorized,
  FullAuthOrganization,
  GetSessionResponse,
} from "../../auth/schema.js";
import { ExtraProjectPublicConfig } from "../../extra/schema.js";
import {
  AUTH_CLIENT_CHANGE_EVENT,
  AUTH_SESSION_CHANGE_EVENT,
  notifyAuthChange,
} from "./events.js";
import { authHttpClient } from "../auth-client-api.js";
import { AuthProviderHtmlProps, AuthProviderProps } from "./schema.js";

export const resolveKrakstackAuthLocale = (locale?: string): "en" | "fr" =>
  locale?.toLowerCase().startsWith("fr") ? "fr" : "en";

const Session = Schema.Redacted(GetSessionResponse, {
  disallowJsonEncode: true,
});
const Unavailable = Schema.Defect();
const SessionResult = AsyncResult.Schema({
  success: Session,
  error: Unavailable,
});
const ConfigResult = AsyncResult.Schema({
  success: ExtraProjectPublicConfig,
  error: Unavailable,
});
const AuthOrganizations = Schema.Array(AuthOrganization);
const ActiveAuthOrganization = Schema.NullOr(FullAuthOrganization);
const AuthInvitations = Schema.Array(AuthInvitation);
const OrganizationsResult = AsyncResult.Schema({
  success: AuthOrganizations,
  error: Unavailable,
});
const ActiveOrganizationResult = AsyncResult.Schema({
  success: ActiveAuthOrganization,
  error: Unavailable,
});
const InvitationsResult = AsyncResult.Schema({
  success: AuthInvitations,
  error: Unavailable,
});
const Model = Schema.Struct({
  session: SessionResult,
  config: ConfigResult,
  organizations: OrganizationsResult,
  activeOrganization: ActiveOrganizationResult,
  invitations: InvitationsResult,
  refreshedSession: Schema.optional(Schema.Number),
}).annotate({ identifier: "AuthProviderModel" });
const Message = UiSchema.TaggedEnum({
  SessionChanged: { result: SessionResult },
  ConfigChanged: { result: ConfigResult },
  OrganizationsChanged: { result: OrganizationsResult },
  ActiveOrganizationChanged: { result: ActiveOrganizationResult },
  InvitationsChanged: { result: InvitationsResult },
  RefreshSession: {},
  RefreshSessionAndWait: { requestId: Schema.Number },
  SessionRefreshCompleted: {
    baseUrl: AuthProviderProps.fields.baseUrl,
    requestId: Schema.Number,
    result: SessionResult,
  },
}).annotate({ identifier: "AuthProviderMessage" });

export type AuthProviderModel = typeof Model.Type;
export type AuthProviderMessage = typeof Message.Type;

export const fetchAuthSession = (baseUrl?: string) =>
  authHttpClient(baseUrl).pipe(
    Effect.flatMap((client) => client.auth.getSession({ query: {} })),
    Effect.catch((error) =>
      error instanceof AuthUnauthorized ||
      (HttpClientError.isHttpClientError(error) &&
        error.reason._tag === "StatusCodeError" &&
        error.reason.response.status === 401)
        ? Effect.succeed(null)
        : Effect.fail(error),
    ),
  );

export class GetAuthSession extends Query.Service<GetAuthSession>()(
  "auth/GetAuthSession",
  {
    args: { baseUrl: AuthProviderProps.fields.baseUrl },
    success: Session,
    error: Unavailable,
    staleTime: "1 minute",
    persist: false,
  },
) {
  static live = this.toLayer(({ baseUrl }) =>
    fetchAuthSession(baseUrl).pipe(Effect.map(Redacted.make)),
  );
}

export class GetAuthOrganizations extends Query.Service<GetAuthOrganizations>()(
  "auth/GetAuthOrganizations",
  {
    args: { baseUrl: AuthProviderProps.fields.baseUrl },
    success: AuthOrganizations,
    error: Unavailable,
    staleTime: "1 minute",
    persist: false,
  },
) {
  static live = this.toLayer(({ baseUrl }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) => client.auth.organizationList()),
    ),
  );
}

export class GetActiveAuthOrganization extends Query.Service<GetActiveAuthOrganization>()(
  "auth/GetActiveAuthOrganization",
  {
    args: {
      baseUrl: AuthProviderProps.fields.baseUrl,
      organizationId: AuthProviderProps.fields.organizationId,
    },
    success: ActiveAuthOrganization,
    error: Unavailable,
    staleTime: "1 minute",
    persist: false,
  },
) {
  static live = this.toLayer(({ baseUrl, organizationId }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.auth.organizationGetFull({
          query: organizationId === undefined ? {} : { organizationId },
        }),
      ),
    ),
  );
}

export class GetAuthInvitations extends Query.Service<GetAuthInvitations>()(
  "auth/GetAuthInvitations",
  {
    args: { baseUrl: AuthProviderProps.fields.baseUrl },
    success: AuthInvitations,
    error: Unavailable,
    staleTime: "1 minute",
    persist: false,
  },
) {
  static live = this.toLayer(({ baseUrl }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.auth.organizationListUserInvitations({ query: {} }),
      ),
    ),
  );
}

export class GetAuthProjectConfig extends Query.Service<GetAuthProjectConfig>()(
  "auth/GetAuthProjectConfig",
  {
    args: {
      baseUrl: AuthProviderProps.fields.baseUrl,
      projectId: Schema.optional(Schema.String),
      clientId: AuthProviderProps.fields.clientId,
      host: AuthProviderProps.fields.host,
      rootHost: AuthProviderProps.fields.rootHost,
    },
    success: ExtraProjectPublicConfig,
    error: Unavailable,
    staleTime: "5 minutes",
  },
) {
  static live = this.toLayer(({ baseUrl, ...query }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.authExtra.getProjectPublicConfig({ query }),
      ),
    ),
  );
}

const invalidateAuthOrganizations = () =>
  Effect.all(
    [
      GetAuthOrganizations.invalidate(),
      GetActiveAuthOrganization.invalidate(),
      GetAuthInvitations.invalidate(),
    ],
    { discard: true },
  );

// Unlike invalidation alone, this waits for the authoritative response.
export const refreshAuthSession = Effect.fn("refreshAuthSession")(function* (
  baseUrl?: string,
) {
  yield* GetAuthSession.invalidate({ baseUrl });
  return yield* GetAuthSession.get({ baseUrl }).pipe(
    Effect.map(Redacted.value),
  );
});

export class RefreshSession extends Command.Service<RefreshSession>()(
  "auth/RefreshProviderSession",
  {
    args: { baseUrl: AuthProviderProps.fields.baseUrl },
    success: Component.Noop,
  },
) {
  static live = this.toLayer(({ baseUrl }) =>
    GetAuthSession.invalidate({ baseUrl }).pipe(
      Effect.andThen(invalidateAuthOrganizations()),
    ),
  );
}

export class RefreshSessionAndWait extends Command.Service<RefreshSessionAndWait>()(
  "auth/RefreshProviderSessionAndWait",
  {
    args: {
      baseUrl: AuthProviderProps.fields.baseUrl,
      requestId: Schema.Number,
    },
    success: Message,
  },
) {
  static layer = this.toLayer(
    Effect.map(
      GetAuthSession,
      (fetchSession) =>
        ({ baseUrl, requestId }) =>
          refreshAuthSession(baseUrl).pipe(
            Effect.provideService(GetAuthSession, fetchSession),
            Effect.ensuring(invalidateAuthOrganizations()),
            Effect.match({
              onSuccess: (session) =>
                Message.SessionRefreshCompleted({
                  baseUrl,
                  requestId,
                  result: AsyncResult.success(Redacted.make(session)),
                }),
              onFailure: (error) =>
                Message.SessionRefreshCompleted({
                  baseUrl,
                  requestId,
                  result: AsyncResult.fail(error),
                }),
            }),
          ),
    ),
  );
  static live = this.layer.pipe(Layer.provide(GetAuthSession.live));
}

export class SignOut extends Command.Service<SignOut>()("auth/SignOut", {
  args: { baseUrl: AuthProviderProps.fields.baseUrl },
  success: Schema.Void,
  error: Unavailable,
}) {
  static live = this.toLayer(({ baseUrl }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) => client.auth.signOut({ payload: {} })),
      Effect.andThen(Effect.sync(notifyAuthChange)),
    ),
  );
}

const SharedState = Schema.Struct({
  ...Model.fields,
  ...AuthProviderHtmlProps.fields,
}).annotate({ identifier: "AuthProviderSharedState" });
export const AuthProviderState = Component.sharedKey({
  name: "KrakstackAuthProvider",
  schema: SharedState,
  message: Message,
  receives: ["RefreshSession"],
});
export type AuthProviderSharedState = typeof SharedState.Type;

type Props = typeof AuthProviderProps.Type;
type State = typeof Model.Type;
type Msg = typeof Message.Type;
const queriesEnabled = (props: Props) =>
  props.enabled ?? Boolean(globalThis.window);

export const authProviderOptions = {
  name: "KrakstackAuthProvider",
  props: AuthProviderProps,
  model: Model,
  message: Message,
  restore: false,
  queries: {
    session: {
      query: GetAuthSession,
      args: ({ props }: { props: Props }) =>
        queriesEnabled(props) && props.loadSession !== false
          ? { baseUrl: props.baseUrl }
          : undefined,
      onChange: (result: typeof SessionResult.Type) =>
        Message.SessionChanged({ result }),
      restore: false,
      dropPrevious: true,
    },
    config: {
      query: GetAuthProjectConfig,
      args: ({ props }: { props: Props }) =>
        !queriesEnabled(props) || props.loadConfig === false
          ? undefined
          : {
              baseUrl: props.baseUrl,
              projectId: props.projectId ?? undefined,
              clientId: props.clientId,
              host: props.host,
              rootHost: props.rootHost,
            },
      onChange: (result: typeof ConfigResult.Type) =>
        Message.ConfigChanged({ result }),
    },
    organizations: {
      query: GetAuthOrganizations,
      args: ({ props }: { props: Props }) =>
        queriesEnabled(props) && props.loadOrganizations
          ? { baseUrl: props.baseUrl }
          : undefined,
      onChange: (result: typeof OrganizationsResult.Type) =>
        Message.OrganizationsChanged({ result }),
      dropPrevious: true,
      restore: false,
    },
    activeOrganization: {
      query: GetActiveAuthOrganization,
      args: ({ props }: { props: Props }) =>
        queriesEnabled(props) && props.loadActiveOrganization
          ? { baseUrl: props.baseUrl, organizationId: props.organizationId }
          : undefined,
      onChange: (result: typeof ActiveOrganizationResult.Type) =>
        Message.ActiveOrganizationChanged({ result }),
      dropPrevious: true,
      restore: false,
    },
    invitations: {
      query: GetAuthInvitations,
      args: ({ props }: { props: Props }) =>
        queriesEnabled(props) && props.loadInvitations
          ? { baseUrl: props.baseUrl }
          : undefined,
      onChange: (result: typeof InvitationsResult.Type) =>
        Message.InvitationsChanged({ result }),
      dropPrevious: true,
      restore: false,
    },
  },
} as const;

export const authProviderShares = {
  key: AuthProviderState,
  schema: SharedState,
  receives: ["RefreshSession"],
  value: ({ model, props }: { model: State; props: Props }) => ({
    ...props,
    ...model,
  }),
} as const;

const authChanges = Subscription.make(
  "auth/ProviderChanges",
  Stream.suspend(() =>
    globalThis.window
      ? Stream.merge(
          Stream.merge(
            Stream.fromEventListener(window, AUTH_CLIENT_CHANGE_EVENT),
            Stream.fromEventListener(window, AUTH_SESSION_CHANGE_EVENT),
          ),
          Stream.merge(
            Stream.fromEventListener(window, "focus"),
            globalThis.document
              ? Stream.fromEventListener(document, "visibilitychange").pipe(
                  Stream.filter(() => document.visibilityState === "visible"),
                )
              : Stream.empty,
          ).pipe(Stream.debounce("25 millis")),
        ).pipe(Stream.as(Message.RefreshSession()))
      : Stream.empty,
  ),
);

export const authProviderBehaviours = {
  init: (): State => ({
    session: AsyncResult.initial(),
    config: AsyncResult.initial(),
    organizations: AsyncResult.initial(),
    activeOrganization: AsyncResult.initial(),
    invitations: AsyncResult.initial(),
  }),
  subscriptions: ({ props }: { props: Props }) =>
    queriesEnabled(props) &&
    (props.loadSession !== false ||
      props.loadOrganizations ||
      props.loadActiveOrganization ||
      props.loadInvitations)
      ? [authChanges]
      : [],
  update: ($: Component.Update<State, Msg, never, Props>, message: Msg) =>
    Message.match(message, {
      SessionChanged: ({ result }) => $.evolve({ session: result }),
      ConfigChanged: ({ result }) => $.evolve({ config: result }),
      OrganizationsChanged: ({ result }) => $.evolve({ organizations: result }),
      ActiveOrganizationChanged: ({ result }) =>
        $.evolve({ activeOrganization: result }),
      InvitationsChanged: ({ result }) => $.evolve({ invitations: result }),
      RefreshSession: () =>
        $.run(RefreshSession.make({ baseUrl: $.props.baseUrl })),
      RefreshSessionAndWait: ({ requestId }) =>
        $.run(
          RefreshSessionAndWait.make({ baseUrl: $.props.baseUrl, requestId }),
        ),
      SessionRefreshCompleted: ({ baseUrl, requestId, result }) =>
        baseUrl === $.props.baseUrl
          ? $.evolve({ refreshedSession: requestId, session: result })
          : $.model,
    }),
};

export const authProviderLayers = [
  GetAuthSession.live,
  GetAuthProjectConfig.live,
  GetAuthOrganizations.live,
  GetActiveAuthOrganization.live,
  GetAuthInvitations.live,
  RefreshSession.live,
  RefreshSessionAndWait.live,
  SignOut.live,
] as const;

export const resolveProjectConfigState = (
  result: AsyncResult.AsyncResult<
    typeof ExtraProjectPublicConfig.Type | null,
    unknown
  >,
) => {
  const projectConfig = AsyncResult.getOrElse(result, () => null);
  if (AsyncResult.isFailure(result)) {
    return {
      status: Option.isSome(result.previousSuccess)
        ? ("degraded" as const)
        : ("error" as const),
      projectConfig,
      error: new KrakstackAuthUnavailableError({
        cause: Cause.squash(result.cause),
      }),
    };
  }
  return {
    status: AsyncResult.isSuccess(result)
      ? ("ready" as const)
      : ("loading" as const),
    error: null,
    projectConfig,
  };
};

export const requireProjectConfig = (
  state: Pick<ReturnType<typeof resolveProjectConfigState>, "status" | "error">,
) => {
  if (state.status === "error") throw state.error;
  return state.status !== "loading";
};

export class KrakstackAuthUnavailableError extends Schema.TaggedError<
  KrakstackAuthUnavailableError,
  { readonly brand: unique symbol }
>()("KrakstackAuthUnavailableError", { cause: Schema.Defect() }) {
  readonly status = 503;
}

export const AuthProviderMessage = Message;
