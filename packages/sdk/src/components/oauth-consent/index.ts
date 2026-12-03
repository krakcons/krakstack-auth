import { Effect, Layer, Option, Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, Query, UiSchema } from "effect/ui";
import { AuthRedirectURLFromString } from "../../auth/schema.js";
import { getOAuthAuthorizationQuery } from "../../oauth/authorization.js";
import { authHttpClient } from "../auth-client-api.js";
import {
  GetAuthOrganizations,
  GetAuthSession,
} from "../auth-provider/index.js";
import { assetUrl, organizationBranding } from "../utils.js";
import {
  ConsentAuthorization,
  ConsentContext,
  ConsentContextArgs,
  ConsentSearch,
  OAuthConsentPropsSchema,
  type OAuthConsentProps,
} from "./schema.js";
export {
  resolveConsentMessages,
  type OAuthConsentMessages,
} from "./messages.js";

export const readConsentAuthorization = (search: string) => {
  const query = getOAuthAuthorizationQuery(search);
  return query === null ? undefined : Redacted.make(query);
};

export const consentRequest = (
  authorization: OAuthConsentProps["authorization"],
) => {
  if (!authorization) return undefined;
  const query = Redacted.value(authorization);
  const decoded = Schema.decodeUnknownOption(ConsentSearch)(
    Object.fromEntries(new URLSearchParams(query)),
  );
  if (Option.isNone(decoded)) return undefined;
  const scope = decoded.value.scope ?? "";
  const scopes = [...new Set(scope.split(/\s+/).filter(Boolean))];
  return {
    clientId: decoded.value.client_id,
    scope,
    scopes,
    organizationRequired: scopes.some(
      (item) => item === "mcp:read" || item === "mcp:write",
    ),
  };
};

export class GetConsentContext extends Query.Service<GetConsentContext>()(
  "auth/GetConsentContext",
  {
    args: ConsentContextArgs.fields,
    success: ConsentContext,
    error: Schema.Literal("Unavailable"),
    staleTime: 0,
    persist: false,
  },
) {
  static live = this.toLayer((args) =>
    Effect.all(
      {
        client: authHttpClient(args.baseUrl).pipe(
          Effect.flatMap((api) =>
            api.auth.oauthPublicClient({ query: { client_id: args.clientId } }),
          ),
          Effect.orElseSucceed(() => null),
        ),
        session: GetAuthSession.get({ baseUrl: args.baseUrl }).pipe(
          Effect.map(Redacted.value),
          Effect.orElseSucceed(() => null),
        ),
        organizations: args.organizationRequired
          ? GetAuthOrganizations.get({ baseUrl: args.baseUrl }).pipe(
              Effect.orElseSucceed(() => []),
            )
          : Effect.succeed([]),
      },
      { concurrency: "unbounded" },
    ).pipe(
      Effect.map(({ client, session, organizations }) => ({
        ...args,
        clientName: client?.client_name || args.clientId,
        email: session?.user.email,
        activeId: session?.session.activeOrganizationId ?? undefined,
        organizations,
      })),
      Effect.mapError(() => "Unavailable" as const),
    ),
  ).pipe(Layer.provide([GetAuthSession.live, GetAuthOrganizations.live]));
}

const ContextResult = AsyncResult.Schema({
  success: ConsentContext,
  error: Schema.Literal("Unavailable"),
});
const Decision = Schema.Struct({
  authorization: ConsentAuthorization,
  baseUrl: OAuthConsentPropsSchema.fields.baseUrl,
  phase: Schema.Literals(["ready", "pending", "redirecting", "failed"]),
  selectedId: Schema.optional(Schema.String),
}).annotate({ identifier: "OAuthConsentDecision" });
const Model = Schema.Struct({
  context: ContextResult,
  decision: Schema.optional(Decision),
  organizationOpen: Schema.Boolean,
}).annotate({ identifier: "OAuthConsentModel" });
type Model = typeof Model.Type;
export const OAuthConsentMessage = UiSchema.TaggedEnum({
  ContextChanged: { result: ContextResult },
  OrganizationOpenChanged: { open: Schema.Boolean },
  Selected: { id: Schema.String },
  Submitted: { accept: Schema.Boolean },
  Completed: { decision: Decision, url: Schema.optional(ConsentAuthorization) },
}).annotate({ identifier: "OAuthConsentMessage" });
const Events = UiSchema.TaggedEnum({
  Navigate: { url: ConsentAuthorization },
}).annotate({ identifier: "OAuthConsentEvent" });

export class SubmitOAuthConsent extends Command.Service<SubmitOAuthConsent>()(
  "auth/SubmitOAuthConsent",
  {
    args: {
      decision: Decision,
      accept: Schema.Boolean,
      scope: Schema.String,
      organizationId: Schema.optional(Schema.String),
    },
    success: OAuthConsentMessage,
  },
) {
  static live = this.toLayer(({ decision, accept, scope, organizationId }) =>
    authHttpClient(decision.baseUrl).pipe(
      Effect.flatMap((api) =>
        api.auth.oauthConsent({
          headers: organizationId
            ? { "x-oauth-consent-organization": organizationId }
            : {},
          // The provider validates the signed request, scopes and organization.
          payload: {
            accept,
            scope,
            oauth_query: Redacted.value(decision.authorization),
          },
        }),
      ),
      Effect.flatMap(({ url }) =>
        Schema.decodeUnknownEffect(
          AuthRedirectURLFromString(globalThis.location?.origin),
        )(url),
      ),
      Effect.match({
        onSuccess: (url) =>
          OAuthConsentMessage.Completed({
            decision,
            url: Redacted.make(url.href),
          }),
        onFailure: () => OAuthConsentMessage.Completed({ decision }),
      }),
    ),
  );
}

const sameRequest = (
  decision: typeof Decision.Type,
  props: OAuthConsentProps,
) =>
  props.authorization !== undefined &&
  decision.baseUrl === props.baseUrl &&
  Redacted.value(decision.authorization) ===
    Redacted.value(props.authorization);

export const consentState = (
  model: Model,
  props: OAuthConsentProps,
  locale = props.locale ?? "en",
) => {
  const request = consentRequest(props.authorization);
  const decision =
    model.decision && sameRequest(model.decision, props)
      ? model.decision
      : undefined;
  const result = model.context;
  const data = AsyncResult.isSuccess(result) ? result.value : undefined;
  const context =
    data?.clientId === request?.clientId &&
    data?.baseUrl === props.baseUrl &&
    data?.organizationRequired === request?.organizationRequired
      ? data
      : undefined;
  const items = (context?.organizations ?? []).map((organization) => {
    const branding = organizationBranding(organization, locale);
    return {
      value: organization.id,
      label: branding?.name ?? organization.name,
      slug: organization.slug,
      image: assetUrl(branding?.logo, props.baseUrl),
    };
  });
  const selectedOrganization = items.find(
    ({ value }) => value === (decision?.selectedId ?? context?.activeId),
  );
  const loading = Boolean(
    request && (AsyncResult.isInitial(result) || (result.waiting && !context)),
  );
  const pending =
    decision?.phase === "pending" || decision?.phase === "redirecting";
  return {
    request,
    decision,
    context,
    items,
    selectedOrganization,
    loading,
    pending,
  };
};

export const oauthConsentOptions = {
  name: "OAuthConsent",
  props: OAuthConsentPropsSchema,
  model: Model,
  message: OAuthConsentMessage,
  events: Events,
  restore: false,
  queries: {
    context: {
      query: GetConsentContext,
      args: ({ props }: { props: OAuthConsentProps }) => {
        const request = consentRequest(props.authorization);
        return (
          request && {
            baseUrl: props.baseUrl,
            clientId: request.clientId,
            organizationRequired: request.organizationRequired,
          }
        );
      },
      restore: false,
      dropPrevious: true,
      onChange: (result: typeof ContextResult.Type) =>
        OAuthConsentMessage.ContextChanged({ result }),
    },
  },
} as const;

type ConsentMessage = typeof OAuthConsentMessage.Type;
type ConsentEvent = typeof Events.Type;
const updateConsent: (
  $: Component.Update<Model, ConsentMessage, ConsentEvent, OAuthConsentProps>,
  message: ConsentMessage,
) =>
  | Model
  | Component.Step<Model, ConsentMessage, ConsentEvent, SubmitOAuthConsent> = (
  $,
  message,
) => {
  if (message._tag === "ContextChanged")
    return $.evolve({ context: message.result, organizationOpen: false });
  const { request, decision, items, selectedOrganization, pending, loading } =
    consentState($.model, $.props);
  const { authorization, baseUrl } = $.props;
  if (message._tag === "OrganizationOpenChanged")
    return $.evolve({
      organizationOpen:
        message.open &&
        request?.organizationRequired === true &&
        !loading &&
        !pending &&
        items.length > 0,
    });
  if (!request || !authorization) return $.model;
  switch (message._tag) {
    case "Selected":
      if (
        pending ||
        !request.organizationRequired ||
        !items.some(({ value }) => value === message.id)
      )
        return $.model;
      return $.evolve({
        organizationOpen: false,
        decision: {
          authorization,
          baseUrl,
          phase: "ready",
          selectedId: message.id,
        },
      });
    case "Submitted": {
      if (
        pending ||
        (message.accept &&
          request.organizationRequired &&
          (loading || !selectedOrganization))
      )
        return $.model;
      const next = {
        authorization,
        baseUrl,
        phase: "pending" as const,
        selectedId: decision?.selectedId,
      };
      return $.evolve({ decision: next, organizationOpen: false }).run(
        SubmitOAuthConsent.make({
          decision: next,
          accept: message.accept,
          scope: request.scope,
          organizationId:
            message.accept && request.organizationRequired
              ? selectedOrganization?.value
              : undefined,
        }),
      );
    }
    case "Completed":
      if (
        !sameRequest(message.decision, $.props) ||
        decision?.phase !== "pending"
      )
        return $.model;
      return message.url
        ? $.evolve({
            decision: { ...message.decision, phase: "redirecting" },
          }).emit(Events.Navigate({ url: message.url }))
        : $.evolve({ decision: { ...message.decision, phase: "failed" } });
  }
};

export const oauthConsentBehaviours = {
  init: (): Model => ({
    context: AsyncResult.initial(),
    organizationOpen: false,
  }),
  update: updateConsent,
};

export const oauthConsentLayers = [
  GetConsentContext.live,
  SubmitOAuthConsent.live,
] as const;
