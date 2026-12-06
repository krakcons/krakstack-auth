import { Effect, Schema, Stream } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, Subscription, UiSchema } from "effect/ui";
import type {
  AuthInvitation,
  FullAuthOrganization,
  GetSessionResponse,
} from "../../auth/schema.js";
import { AUTH_CLIENT_CHANGE_EVENT } from "../auth-provider/events.js";
import {
  isInvitationExpired,
  nextInvitationExpiration,
} from "../invitation-expiration.js";
import { organizationScope } from "../organization-scope.js";
import { organizationCapabilities } from "../organization-switcher/index.js";
import { ListSentOrganizationInvitations } from "../organization-switcher/queries.js";
import {
  ScopedInvitationsTableProps,
  type OrganizationInvitationsTableProps,
} from "./schema.js";

export const OrganizationInvitationsTableEvent = UiSchema.TaggedEnum({
  CancelInvitation: {
    organizationId: Schema.String,
    invitationId: Schema.String,
  },
}).annotate({ identifier: "OrganizationInvitationsTableEvent" });

export const invitationScope = (
  props: OrganizationInvitationsTableProps,
  provider?: {
    baseUrl?: string | undefined;
    session: typeof GetSessionResponse.Type;
    organization: FullAuthOrganization | null;
  },
) => {
  const { baseUrl, organizationId, source } = organizationScope(
    props,
    provider,
  );
  if (!organizationId) return;
  const active =
    source?.organization?.id === organizationId ? source.organization : null;
  const userId = source?.session?.user.id;
  return {
    organizationId,
    organizationSlug: props.organizationSlug ?? active?.slug ?? organizationId,
    baseUrl,
    userId,
    canManageMembers:
      props.canManageMembers ??
      (userId !== undefined &&
        organizationCapabilities(active, userId, false).canUpdate),
  };
};

export const canCancelInvitation = (
  invitation: AuthInvitation,
  organizationId: string,
  canManageMembers: boolean,
  now = Date.now(),
) =>
  canManageMembers &&
  invitation.organizationId === organizationId &&
  invitation.status === "pending" &&
  !isInvitationExpired(invitation, now);

export const OrganizationInvitationsTableMessage = UiSchema.TaggedEnum({
  CancelRequested: { invitationId: Schema.String },
  ClockAdvanced: { now: Schema.Number },
  Refresh: {},
}).annotate({ identifier: "OrganizationInvitationsTableMessage" });
const Message = OrganizationInvitationsTableMessage;
const Model = Schema.Struct({ now: Schema.Number }).annotate({
  identifier: "OrganizationInvitationsModel",
});

class RefreshInvitations extends Command.Service<RefreshInvitations>()(
  "auth/RefreshOrganizationInvitations",
  {
    args: ListSentOrganizationInvitations.args.fields,
    success: Component.Noop,
  },
) {
  static live = this.toLayer((scope) =>
    ListSentOrganizationInvitations.invalidate(scope),
  );
}

const queryScope = ({
  baseUrl,
  organizationId,
}: ScopedInvitationsTableProps) => ({
  baseUrl,
  organizationId,
});

export const organizationInvitationsTableOptions = {
  name: "ScopedOrganizationInvitationsTable",
  props: ScopedInvitationsTableProps,
  model: Model,
  message: Message,
  events: OrganizationInvitationsTableEvent,
  restore: false,
  queries: {
    invitations: {
      query: ListSentOrganizationInvitations,
      args: ({ props }: { props: ScopedInvitationsTableProps }) =>
        queryScope(props),
      restore: false,
      dropPrevious: true,
    },
  },
} as const;

type Queries = {
  invitations: Component.QueryOne<typeof ListSentOrganizationInvitations>;
};
type State = typeof Model.Type;
type Msg = typeof Message.Type;
type Event = typeof OrganizationInvitationsTableEvent.Type;
const update: (
  context: Component.Update<
    State,
    Msg,
    Event,
    ScopedInvitationsTableProps,
    Queries
  >,
  message: Msg,
) => State | Component.Step<State, Msg, Event, RefreshInvitations> =
  Component.define(organizationInvitationsTableOptions).update({
    CancelRequested: ($, { invitationId }) => {
      const { pending, organizationId, canManageMembers } = $.props;
      if (pending) return $.model;
      const invitation = AsyncResult.getOrElse(
        $.queries.invitations,
        () => [],
      ).find(({ id }) => id === invitationId);
      return invitation &&
        canCancelInvitation(invitation, organizationId, canManageMembers)
        ? $.emit(
            OrganizationInvitationsTableEvent.CancelInvitation({
              organizationId,
              invitationId,
            }),
          )
        : $.model;
    },
    ClockAdvanced: ($, { now }) => $.evolve({ now }),
    Refresh: ($) => $.run(RefreshInvitations.make(queryScope($.props))),
  });

const authChanges = Subscription.make(
  "auth/OrganizationInvitationsChanges",
  Stream.suspend(() =>
    globalThis.window
      ? Stream.fromEventListener(window, AUTH_CLIENT_CHANGE_EVENT).pipe(
          Stream.as(Message.Refresh()),
        )
      : Stream.empty,
  ),
);

export const organizationInvitationsTableBehaviours = {
  init: (): State => ({ now: 0 }),
  update,
  subscriptions: ({
    queries,
  }: {
    queries: {
      invitations: Stream.Success<
        ReturnType<typeof ListSentOrganizationInvitations.changes>
      >;
    };
  }) => {
    const expiresAt = nextInvitationExpiration(
      AsyncResult.getOrElse(queries.invitations, () => []),
      Date.now(),
    );
    if (expiresAt === undefined) return [authChanges];
    return [
      authChanges,
      Subscription.make(
        `auth/OrganizationInvitationsExpiry/${expiresAt}`,
        Stream.fromEffect(
          Effect.gen(function* () {
            let now = Date.now();
            while (now < expiresAt) {
              yield* Effect.sleep(Math.min(expiresAt - now, 2_147_483_647));
              now = Date.now();
            }
            return Message.ClockAdvanced({ now });
          }),
        ),
      ),
    ];
  },
};

export const organizationInvitationsTableLayers = [
  ListSentOrganizationInvitations.live,
  RefreshInvitations.live,
] as const;
