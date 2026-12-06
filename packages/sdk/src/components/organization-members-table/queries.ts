import { Effect, Layer, Schema, Stream } from "effect";
import { Command, Component, Query, Subscription } from "effect/ui";
import { AUTH_CLIENT_CHANGE_EVENT } from "../auth-provider/events.js";
import {
  ListOrganizationMembers,
  ListSentOrganizationInvitations,
  memberDirectoryQuery,
} from "../organization-switcher/queries.js";
import {
  OrganizationMembersTableEvent,
  OrganizationMembersTableMessage as Message,
  ScopedMembersTableProps,
} from "./schema.js";

class RefreshMembers extends Command.Service<RefreshMembers>()(
  "auth/RefreshOrganizationMembers",
  {
    args: {
      baseUrl: Schema.optional(Schema.String),
      organizationId: Schema.String,
    },
    success: Component.Noop,
  },
) {
  static live = this.toLayer((scope) =>
    ListOrganizationMembers.invalidate(scope),
  );
}

const refreshOnAuthChange = Subscription.make(
  "auth/OrganizationMembersChanges",
  Stream.suspend(() =>
    globalThis.window
      ? Stream.fromEventListener(window, AUTH_CLIENT_CHANGE_EVENT).pipe(
          Stream.as(Message.Refresh()),
        )
      : Stream.empty,
  ),
);

export const organizationMembersTableOptions = {
  name: "ScopedOrganizationMembersTable",
  props: ScopedMembersTableProps,
  model: Schema.Null,
  message: Message,
  events: OrganizationMembersTableEvent,
  queries: {
    members: {
      ...memberDirectoryQuery,
      args: ({ props }: { props: ScopedMembersTableProps }) => ({
        baseUrl: props.baseUrl,
        organizationId: props.organizationId,
      }),
    },
  },
  restore: false,
} as const;

const update: (
  context: Component.Update<
    null,
    typeof Message.Type,
    typeof OrganizationMembersTableEvent.Type,
    ScopedMembersTableProps,
    { members: Component.QueryOne<typeof ListOrganizationMembers> }
  >,
  message: typeof Message.Type,
) => null | Component.Step<
  null,
  typeof Message.Type,
  typeof OrganizationMembersTableEvent.Type,
  RefreshMembers
> = Component.define(organizationMembersTableOptions).update({
  Refresh: ($) =>
    $.run(
      RefreshMembers.make({
        baseUrl: $.props.baseUrl,
        organizationId: $.props.organizationId,
      }),
    ),
  ActionRequested: ($, { event }) => $.emit(event),
});

export const organizationMembersTableBehaviours = {
  init: () => null,
  update,
  subscriptions: () => [refreshOnAuthChange],
};

export const organizationMembersTableLayers = [
  ListOrganizationMembers.live,
  RefreshMembers.live,
] as const;

export const organizationMemberQueryLayers = [
  ListOrganizationMembers.live,
  ListSentOrganizationInvitations.live,
] as const;

export const watchOrganizationMembers = (
  args: Parameters<typeof ListOrganizationMembers.changes>[0],
  events: EventTarget,
  listeners: {
    members?: (
      value: Stream.Success<ReturnType<typeof ListOrganizationMembers.changes>>,
    ) => void;
    invitations?: (
      value: Stream.Success<
        ReturnType<typeof ListSentOrganizationInvitations.changes>
      >,
    ) => void;
  },
) =>
  Effect.all(
    [
      listeners.members
        ? ListOrganizationMembers.changes(args).pipe(
            Stream.runForEach((value) =>
              Effect.sync(() => listeners.members?.(value)),
            ),
          )
        : Effect.void,
      listeners.invitations
        ? ListSentOrganizationInvitations.changes(args).pipe(
            Stream.runForEach((value) =>
              Effect.sync(() => listeners.invitations?.(value)),
            ),
          )
        : Effect.void,
      // The React model adapter mounts commands in separate Effect UI roots.
      // Bridge their auth change notifications into this scoped query cache.
      Stream.fromEventListener(events, AUTH_CLIENT_CHANGE_EVENT).pipe(
        Stream.runForEach(() =>
          Effect.all(
            [
              listeners.members
                ? ListOrganizationMembers.invalidate(args)
                : Effect.void,
              listeners.invitations
                ? ListSentOrganizationInvitations.invalidate(args)
                : Effect.void,
            ],
            { discard: true },
          ),
        ),
      ),
    ],
    { concurrency: "unbounded", discard: true },
  ).pipe(
    Effect.provide(
      Layer.mergeAll(Query.layer(), ...organizationMemberQueryLayers),
    ),
  );
