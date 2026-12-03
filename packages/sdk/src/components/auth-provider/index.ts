import { Cause, Effect, Option, Redacted, Schema, Stream } from "effect";
import { HttpClientError } from "effect/http";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, Query, Subscription, UiSchema } from "effect/ui";
import { GetSessionResponse } from "../../auth/schema.js";
import { ExtraProjectPublicConfig } from "../../extra/schema.js";
import { AUTH_CLIENT_CHANGE_EVENT } from "./events.js";
import { authHttpClient } from "../auth-client-api.js";
import { AuthProviderProps } from "./schema.js";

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
const Model = Schema.Struct({
  session: SessionResult,
  config: ConfigResult,
}).annotate({ identifier: "AuthProviderModel" });
const Message = UiSchema.TaggedEnum({
  SessionChanged: { result: SessionResult },
  ConfigChanged: { result: ConfigResult },
  RefreshSession: {},
}).annotate({ identifier: "AuthProviderMessage" });

export type AuthProviderModel = typeof Model.Type;
export type AuthProviderMessage = typeof Message.Type;
export class GetAuthSession extends Query.Service<GetAuthSession>()(
  "auth/GetAuthSession",
  {
    args: { baseUrl: AuthProviderProps.fields.baseUrl },
    success: Session,
    error: Unavailable,
    staleTime: "1 minute",
  },
) {
  static live = this.toLayer(({ baseUrl }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) => client.auth.getSession({ query: {} })),
      Effect.catch((error) =>
        HttpClientError.isHttpClientError(error) &&
        error.reason._tag === "StatusCodeError" &&
        error.reason.response.status === 401
          ? Effect.succeed(null)
          : Effect.fail(error),
      ),
      Effect.map(Redacted.make),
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

class RefreshSession extends Command.Service<RefreshSession>()(
  "auth/RefreshProviderSession",
  {
    args: { baseUrl: AuthProviderProps.fields.baseUrl },
    success: Component.Noop,
  },
) {
  static live = this.toLayer(({ baseUrl }) =>
    GetAuthSession.invalidate({ baseUrl }),
  );
}

const SharedState = Schema.Struct({
  ...Model.fields,
  ...AuthProviderProps.fields,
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
        (props.enabled ?? Boolean(globalThis.window))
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
        !(props.enabled ?? Boolean(globalThis.window)) ||
        props.loadConfig === false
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
          Stream.fromEventListener(window, AUTH_CLIENT_CHANGE_EVENT),
          Stream.fromEventListener(window, "focus"),
        ).pipe(Stream.as(Message.RefreshSession()))
      : Stream.empty,
  ),
);

export const authProviderBehaviours = {
  init: (): State => ({
    session: AsyncResult.initial(),
    config: AsyncResult.initial(),
  }),
  subscriptions: ({ props }: { props: Props }) =>
    props.enabled === false ? [] : [authChanges],
  update: ($: Component.Update<State, Msg, never, Props>, message: Msg) =>
    Message.match(message, {
      SessionChanged: ({ result }) => $.evolve({ session: result }),
      ConfigChanged: ({ result }) => $.evolve({ config: result }),
      RefreshSession: () =>
        $.run(RefreshSession.make({ baseUrl: $.props.baseUrl })),
    }),
};

export const authProviderLayers = [
  GetAuthSession.live,
  GetAuthProjectConfig.live,
  RefreshSession.live,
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

export class KrakstackAuthUnavailableError extends Schema.TaggedError<
  KrakstackAuthUnavailableError,
  { readonly brand: unique symbol }
>()("KrakstackAuthUnavailableError", { cause: Schema.Defect() }) {
  readonly status = 503;
}

export const AuthProviderMessage = Message;
