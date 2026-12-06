import { Cause, Effect, Schema, Stream } from "effect";
import { HttpClientError } from "effect/http";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, Query, Subscription, UiSchema } from "effect/ui";
import {
  AuthForbidden,
  AuthUnauthorized,
  type GetSessionResponse,
} from "../../auth/schema.js";
import { authHttpClient } from "../auth-client-api.js";
import {
  notifyAuthChange,
  notifyAuthSessionChange,
} from "../auth-provider/events.js";
import {
  MemberAccess,
  MemberAccessScope,
  MemberRequiredPropsSchema,
} from "./schema.js";

export const noMemberAccess = {
  allowed: false,
  invitation: null,
  organization: null,
} as const satisfies MemberAccess;

// Never use a previous success while revalidating authorization.
export const currentMemberResult = <A, E>(
  result: AsyncResult.AsyncResult<A, E>,
) =>
  AsyncResult.isSuccess(result) && !result.waiting ? result.value : undefined;

export const makeMemberAccessScope = (
  organizationId: string,
  session: GetSessionResponse,
  baseUrl?: string,
  locale?: MemberAccessScope["locale"],
): MemberAccessScope | undefined =>
  session
    ? {
        organizationId,
        baseUrl,
        locale,
        userId: session.user.id,
        sessionId: session.session.id,
      }
    : undefined;

export const fetchMemberAccess = Effect.fn("fetchMemberAccess")(function* ({
  organizationId,
  baseUrl,
  locale,
}: MemberAccessScope) {
  const client = yield* authHttpClient(baseUrl);
  const current = yield* client.auth
    .organizationSetActive({ payload: { organizationId } })
    .pipe(
      Effect.catch((error) => {
        if (error instanceof AuthForbidden) return Effect.succeed(null);
        if (
          error instanceof AuthUnauthorized ||
          (HttpClientError.isHttpClientError(error) &&
            error.reason._tag === "StatusCodeError" &&
            error.reason.response.status === 401)
        )
          return Effect.succeed(undefined);
        return Effect.fail(error);
      }),
    );
  if (current?.id === organizationId) {
    yield* Effect.sync(notifyAuthSessionChange);
    return { allowed: true } as const;
  }
  if (current === undefined) return noMemberAccess;

  const { organization, invitations } = yield* Effect.all(
    {
      organization: client.authExtra
        .getOrganizationPublicProfile({ query: { organizationId, locale } })
        .pipe(Effect.orElseSucceed(() => null)),
      invitations: client.auth.organizationListUserInvitations({ query: {} }),
    },
    { concurrency: "unbounded" },
  );
  return {
    allowed: false,
    organization,
    invitation:
      invitations.find(
        (invitation) =>
          invitation.status === "pending" &&
          invitation.organizationId === organizationId,
      ) ?? null,
  } as const;
});

export class GetMemberAccess extends Query.Service<GetMemberAccess>()(
  "auth/GetMemberAccess",
  {
    args: MemberAccessScope.fields,
    success: MemberAccess,
    error: Schema.Defect(),
    staleTime: 0,
    persist: false,
  },
) {
  static live = this.toLayer(fetchMemberAccess);
}

export const memberAccessQuery = {
  query: GetMemberAccess,
  restore: false,
  dropPrevious: true,
} as const;

export const memberAccessDetails = (
  access: Exclude<MemberAccess, { allowed: true }>,
  organizationId: string,
  contactEmail?: string,
) => ({
  displayName:
    access.organization?.displayName ??
    access.organization?.name ??
    access.invitation?.organizationName ??
    organizationId,
  contactEmail:
    access.organization?.contactEmail ??
    access.organization?.emails?.[0]?.email ??
    contactEmail,
});

export const memberInvitationExpired = (
  invitation: { readonly expiresAt: Date },
  now = Date.now(),
) => !(invitation.expiresAt.getTime() > now);

const SwitchArgs = Schema.Struct({
  signInHref: Schema.String,
  baseUrl: Schema.optional(Schema.String),
}).annotate({ identifier: "SwitchMemberAccountArgs" });

const AcceptArgs = Schema.Struct({
  scope: MemberAccessScope,
  invitationId: Schema.String,
  expiresAt: Schema.DateFromString,
}).annotate({ identifier: "AcceptMemberInvitationArgs" });

export const MemberRequiredMessage = UiSchema.TaggedEnum({
  AcceptPressed: AcceptArgs.fields,
  AcceptCompleted: {
    scope: MemberAccessScope,
    error: Schema.optional(Schema.String),
  },
  ExpirationReached: {},
  Refresh: {},
  SwitchRequested: SwitchArgs.fields,
  SwitchFailed: {},
}).annotate({ identifier: "MemberRequiredMessage" });

export const invitationExpiry = (invitation: { readonly expiresAt: Date }) =>
  Subscription.make(
    `auth/MemberInvitationExpiry/${invitation.expiresAt.getTime()}`,
    Stream.fromEffect(
      Effect.suspend(() =>
        Effect.sleep(
          Math.max(0, invitation.expiresAt.getTime() - Date.now()),
        ).pipe(Effect.as(MemberRequiredMessage.ExpirationReached())),
      ),
    ),
  );

export class RefreshMemberAccess extends Command.Service<RefreshMemberAccess>()(
  "auth/RefreshMemberAccess",
  { args: {}, success: Component.Noop },
) {
  static live = this.toLayer(() => GetMemberAccess.invalidate());
}

export class SwitchMemberAccount extends Command.Service<SwitchMemberAccount>()(
  "auth/SwitchMemberAccount",
  { args: SwitchArgs.fields, success: MemberRequiredMessage },
) {
  static live = this.toLayer(({ baseUrl, signInHref }) =>
    Effect.gen(function* () {
      const target = new URL(signInHref, window.location.href);
      if (target.protocol !== "http:" && target.protocol !== "https:") {
        return MemberRequiredMessage.SwitchFailed();
      }
      const client = yield* authHttpClient(baseUrl);
      yield* client.auth.signOut({ payload: {} });
      notifyAuthChange();
      window.location.replace(target.href);
      return MemberRequiredMessage.Refresh();
    }).pipe(
      Effect.catchCause(() =>
        Effect.succeed(MemberRequiredMessage.SwitchFailed()),
      ),
    ),
  );
}

export class AcceptMemberInvitation extends Command.Service<AcceptMemberInvitation>()(
  "auth/AcceptMemberInvitation",
  { args: AcceptArgs.fields, success: MemberRequiredMessage },
) {
  static layer = <R>(
    reconcile: Effect.Effect<
      (
        scope: MemberAccessScope,
      ) => Effect.Effect<unknown, unknown, Command.FrameworkService>,
      never,
      R
    >,
  ) =>
    this.toLayer(
      Effect.map(
        reconcile,
        (refresh) =>
          ({ scope, invitationId, expiresAt }) =>
            Effect.gen(function* () {
              if (memberInvitationExpired({ expiresAt })) return;
              const client = yield* authHttpClient(scope.baseUrl);
              yield* client.auth.organizationAcceptInvitation({
                payload: { invitationId },
              });
              yield* client.auth
                .organizationSetActive({
                  payload: { organizationId: scope.organizationId },
                })
                .pipe(Effect.catchCause(() => Effect.void));
              yield* refresh(scope);
            }).pipe(
              Effect.matchCause({
                onSuccess: () =>
                  MemberRequiredMessage.AcceptCompleted({ scope }),
                onFailure: (cause) => {
                  const error = Cause.squash(cause);
                  return MemberRequiredMessage.AcceptCompleted({
                    scope,
                    error: error instanceof Error ? error.message : "",
                  });
                },
              }),
            ),
      ),
    );
}

const Model = Schema.Struct({
  pending: Schema.optional(MemberAccessScope),
  latest: Schema.optional(
    Schema.Struct({
      scope: MemberAccessScope,
      error: Schema.optional(Schema.String),
    }),
  ),
  expirationTick: Schema.Number,
  switchStatus: Schema.Literals(["idle", "pending", "failed"]),
}).annotate({ identifier: "MemberRequiredModel" });

export const memberRequiredOptions = {
  name: "MemberRequired",
  props: MemberRequiredPropsSchema,
  message: MemberRequiredMessage,
  model: Model,
  restore: false,
} as const;

export const readMemberAccessOptions = {
  name: "ReadMemberAccess",
  props: MemberAccessScope,
  model: Schema.Null,
  message: MemberRequiredMessage,
  queries: {
    access: {
      ...memberAccessQuery,
      args: ({ props }: { props: MemberAccessScope }) => props,
    },
  },
  restore: false,
} as const;

type AccessMessage = typeof MemberRequiredMessage.Type;
const updateReadMemberAccess: (
  context: Component.Update<null, AccessMessage, never, MemberAccessScope, {
    access: Component.QueryOne<typeof GetMemberAccess>;
  }>,
  message: AccessMessage,
) => null | Component.Step<null, AccessMessage, never, RefreshMemberAccess> =
  Component.define(readMemberAccessOptions).update(($, message) =>
    message._tag === "Refresh" ? $.run(RefreshMemberAccess.make({})) : $.model,
  );

export const readMemberAccessBehaviours = {
  init: () => null,
  update: updateReadMemberAccess,
};

export const readMemberAccessLayers = [GetMemberAccess.live, RefreshMemberAccess.live] as const;

const sameScope = (
  a: MemberAccessScope | undefined,
  b: MemberAccessScope | undefined,
) =>
  a !== undefined &&
  b !== undefined &&
  a.baseUrl === b.baseUrl &&
  a.organizationId === b.organizationId &&
  a.locale === b.locale &&
  a.userId === b.userId &&
  a.sessionId === b.sessionId;

type State = typeof Model.Type;
export const memberInvitationStatus = (
  model: State,
  scope?: MemberAccessScope,
) => ({
  accepting: sameScope(model.pending, scope),
  error: sameScope(model.latest?.scope, scope)
    ? model.latest?.error
    : undefined,
});

type Message = typeof MemberRequiredMessage.Type;
type Props = typeof MemberRequiredPropsSchema.Type;
type Commands =
  AcceptMemberInvitation | RefreshMemberAccess | SwitchMemberAccount;
const update: (
  context: Component.Update<State, Message, never, Props>,
  message: Message,
) => State | Component.Step<State, Message, never, Commands> = Component.define(
  memberRequiredOptions,
).update({
  AcceptPressed: ($, { scope, invitationId, expiresAt }) =>
    sameScope($.model.pending, scope) || memberInvitationExpired({ expiresAt })
      ? $.model
      : $.evolve({ pending: scope, latest: undefined }).run(
          AcceptMemberInvitation.make({ scope, invitationId, expiresAt }),
        ),
  AcceptCompleted: ($, { scope, error }) =>
    sameScope($.model.pending, scope)
      ? $.evolve({ pending: undefined, latest: { scope, error } })
      : $.model,
  ExpirationReached: ($) =>
    $.evolve({ expirationTick: $.model.expirationTick + 1 }),
  Refresh: ($) => $.run(RefreshMemberAccess.make({})),
  SwitchRequested: ($, { signInHref, baseUrl }) =>
    $.model.switchStatus === "pending"
      ? $.model
      : $.evolve({ switchStatus: "pending" }).run(
          SwitchMemberAccount.make({ signInHref, baseUrl }),
        ),
  SwitchFailed: ($) => $.evolve({ switchStatus: "failed" }),
});

export const memberRequiredBehaviours = {
  init: (): State => ({ expirationTick: 0, switchStatus: "idle" }),
  update,
};
