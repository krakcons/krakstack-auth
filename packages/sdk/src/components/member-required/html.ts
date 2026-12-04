import { Button } from "@krak-stack/registry/effectcn/form";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Check, LoaderCircle } from "@krak-stack/registry/lucide-effect";
import { Effect, Layer, Redacted, Stream } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, Subscription } from "effect/ui";
import { Html } from "effect/ui/html";
import {
  AUTH_CLIENT_CHANGE_EVENT,
  notifyAuthChange,
} from "../auth-provider/events.js";
import {
  AuthProviderState,
  GetAuthSession,
  refreshAuthSession,
  resolveKrakstackAuthLocale,
} from "../auth-provider/index.js";
import { OrganizationAccessRequired } from "../organization-access-required/html.js";
import { memberRequiredClasses as classes } from "./classes.js";
import {
  AcceptMemberInvitation,
  currentMemberResult,
  GetMemberAccess,
  invitationExpiry,
  makeMemberAccessScope,
  memberAccessDetails,
  memberInvitationExpired,
  memberInvitationStatus,
  memberRequiredBehaviours,
  MemberRequiredMessage,
  memberRequiredOptions,
  noMemberAccess,
  RefreshMemberAccess,
  SwitchMemberAccount,
} from "./index.js";
import { interpolate, resolveMemberRequiredMessages } from "./messages.js";

export type { MemberRequiredSharedProps as MemberRequiredProps } from "./schema.js";
export type { MemberRequiredMessages } from "./messages.js";

const authChanges = Subscription.make(
  "auth/MemberRequiredChanges",
  Stream.suspend(() =>
    globalThis.window
      ? Stream.merge(
          Stream.fromEventListener(window, AUTH_CLIENT_CHANGE_EVENT),
          Stream.merge(
            Stream.fromEventListener(window, "focus"),
            Stream.fromEventListener(document, "visibilitychange").pipe(
              Stream.filter(() => document.visibilityState === "visible"),
            ),
          ).pipe(Stream.debounce("25 millis")),
        ).pipe(Stream.as(MemberRequiredMessage.Refresh()))
      : Stream.empty,
  ),
);

export const MemberRequiredView = Html.component({
  ...memberRequiredOptions,
  reads: {
    auth: { owner: AuthProviderState, optional: true },
    localeConfig: krakstackLocaleRead,
  },
  slots: ["content"],
  queries: {
    access: {
      query: GetMemberAccess,
      args: ({ props, reads }) => {
        const auth = reads.auth;
        return auth &&
          auth.enabled !== false &&
          auth.loadSession !== false &&
          AsyncResult.isSuccess(auth.session)
          ? makeMemberAccessScope(
              props.organizationId,
              Redacted.value(auth.session.value),
              auth.baseUrl,
              auth.locale,
            )
          : undefined;
      },
      dropPrevious: true,
      restore: false,
    },
  },
}).make({
  ...memberRequiredBehaviours,
  subscriptions: ({ queries }) => {
    const access = currentMemberResult(queries.access);
    const invitation = access && !access.allowed ? access.invitation : null;
    return invitation && !memberInvitationExpired(invitation)
      ? [authChanges, invitationExpiry(invitation)]
      : [authChanges];
  },
  view: (h, model) => {
    const { auth, localeConfig } = h.reads;
    const locale =
      auth?.locale ?? resolveKrakstackAuthLocale(localeConfig?.locale);
    const m = resolveMemberRequiredMessages(locale, h.props.messages);
    const loading = () =>
      h.span
        .attrs({
          role: "status",
          "aria-label": m.member_required_loading,
        })
        .children(LoaderCircle(h, { size: 20, className: "animate-spin" }));
    const sessionResult = auth?.session;
    const session =
      auth?.enabled !== false && auth?.loadSession !== false && sessionResult
        ? currentMemberResult(sessionResult)
        : undefined;
    if (!auth || session === undefined) {
      if (sessionResult && !AsyncResult.isFailure(sessionResult))
        return loading();
    }
    const account = session && Redacted.value(session);
    const scope =
      account &&
      makeMemberAccessScope(
        h.props.organizationId,
        account,
        auth?.baseUrl,
        auth?.locale,
      );
    const access = scope
      ? currentMemberResult(h.queries.access)
      : noMemberAccess;
    if (!access && !AsyncResult.isFailure(h.queries.access)) return loading();
    if (scope && access?.allowed && model.switchStatus !== "pending")
      return h.slots.content;

    const denied = access && !access.allowed ? access : noMemberAccess;
    const { invitation } = denied;
    const { organizationId, contactEmail, messages, signInHref } = h.props;
    const details = memberAccessDetails(denied, organizationId, contactEmail);
    const expired = invitation && memberInvitationExpired(invitation);
    const { accepting, error } = memberInvitationStatus(
      model,
      scope || undefined,
    );
    return h.main.class(classes.root).children(
      OrganizationAccessRequired(h, {
        props: {
          organizationName: details.displayName,
          contactEmail: details.contactEmail,
          messages,
          signInHref,
          locale,
          accountEmail: account?.user.email,
          switchStatus: model.switchStatus,
        },
        onEmit: {
          SwitchRequested: ({ signInHref }) =>
            MemberRequiredMessage.SwitchRequested({
              signInHref,
              baseUrl: auth?.baseUrl,
            }),
        },
        slots: {
          content: h.div.class("contents").children(
            invitation &&
              h.p
                .class(classes.notice)
                .children(
                  interpolate(
                    expired
                      ? m.member_required_invite_expired
                      : m.member_required_invite_found,
                    { organization: details.displayName },
                  ),
                ),
            error !== undefined &&
              h.p
                .attr("role", "alert")
                .class(classes.error)
                .children(error || m.member_required_accept_error),
          ),
          actions:
            invitation && scope && !expired
              ? Button(h, {
                  props: { type: "button", disabled: accepting },
                  onPress: MemberRequiredMessage.AcceptPressed({
                    scope,
                    invitationId: invitation.id,
                    expiresAt: invitation.expiresAt,
                  }),
                }).children(
                  accepting
                    ? LoaderCircle(h, { size: 16, className: "animate-spin" })
                    : Check(h, { size: 16 }),
                  accepting
                    ? m.member_required_accepting_invite
                    : m.member_required_accept_invite,
                )
              : h.div.class("contents").children(),
        },
      }),
    );
  },
});

const acceptLive = AcceptMemberInvitation.layer(
  Effect.map(
    GetAuthSession,
    (fetchSession) => (scope) =>
      refreshAuthSession(scope.baseUrl).pipe(
        Effect.provideService(GetAuthSession, fetchSession),
        Effect.ensuring(GetMemberAccess.invalidate(scope)),
        Effect.ensuring(Effect.sync(notifyAuthChange)),
      ),
  ),
).pipe(Layer.provide(GetAuthSession.live));

export const MemberRequired = MemberRequiredView.pipe(
  Component.provide([
    GetMemberAccess.live,
    acceptLive,
    RefreshMemberAccess.live,
    SwitchMemberAccount.live,
  ]),
);
