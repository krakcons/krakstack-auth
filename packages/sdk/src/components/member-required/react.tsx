import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { Cause, Effect, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Check, Loader2 } from "lucide-react";
import { useCallback, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  runRefreshAuthSession,
  useAuth,
  useSession,
} from "../auth-provider/react.js";
import { resolveKrakstackAuthLocale } from "../auth-provider/index.js";
import { useInvitationExpirationClock } from "../invitation-expiration.js";
import { OrganizationAccessRequired } from "../organization-access-required/react.js";
import { useRefreshOnAuthChange } from "../use-refresh-on-auth-change.js";
import { memberRequiredClasses as classes } from "./classes.js";
import {
  AcceptMemberInvitation,
  currentMemberResult,
  makeMemberAccessScope,
  memberAccessDetails,
  memberInvitationExpired,
  memberInvitationStatus,
  memberRequiredBehaviours,
  MemberRequiredMessage,
  memberRequiredOptions,
  readMemberAccessBehaviours,
  readMemberAccessLayers,
  readMemberAccessOptions,
  RefreshMemberAccess,
  SwitchMemberAccount,
} from "./index.js";
import { interpolate, resolveMemberRequiredMessages } from "./messages.js";
import {
  MemberAccessScope,
  type MemberRequiredSharedProps,
} from "./schema.js";

export type { MemberRequiredMessages } from "./messages.js";
export type MemberRequiredProps = MemberRequiredSharedProps & {
  children?: ReactNode;
};

const accessKeySchema = Schema.fromJsonString(MemberAccessScope);
const MemberModel = React.component(memberRequiredOptions)
  .make(memberRequiredBehaviours)
  .pipe(
    Component.provide([
      AcceptMemberInvitation.layer(
        Effect.succeed(({ baseUrl }) => runRefreshAuthSession(baseUrl)),
      ),
      RefreshMemberAccess.live,
      SwitchMemberAccount.live,
    ]),
  );

const ReadAccess = React.component(readMemberAccessOptions)
  .make(readMemberAccessBehaviours)
  .pipe(Component.provide(readMemberAccessLayers));

const Loading = ({ label }: { label: string }) => (
  <span role="status" aria-label={label}>
    <Loader2 className="size-5 animate-spin" aria-hidden="true" />
  </span>
);

export const MemberRequired = ({ children, ...props }: MemberRequiredProps) => {
  const auth = useAuth();
  const locale = resolveKrakstackAuthLocale(useKrakstackLocale(auth?.locale));
  const result = useSession();
  const copy = resolveMemberRequiredMessages(locale, props.messages);
  if (AsyncResult.isFailure(result)) throw Cause.squash(result.cause);
  if (!AsyncResult.isSuccess(result))
    return <Loading label={copy.member_required_loading} />;
  const scope = makeMemberAccessScope(
    props.organizationId,
    result.value,
    auth?.baseUrl,
    locale,
  );
  return scope ? (
    <MemberGate
      key={Schema.encodeSync(accessKeySchema)(scope)}
      props={props}
      scope={scope}
      sessionWaiting={result.waiting}
    >
      {children}
    </MemberGate>
  ) : result.waiting ? (
    <Loading label={copy.member_required_loading} />
  ) : (
    <main className={classes.root}>
      <OrganizationAccessRequired
        organizationName={props.organizationId}
        contactEmail={props.contactEmail}
        messages={props.messages}
        signInHref={props.signInHref}
      />
    </main>
  );
};

const MemberGate = ({
  props,
  scope,
  sessionWaiting,
  children,
}: {
  props: MemberRequiredSharedProps;
  scope: MemberAccessScope;
  sessionWaiting: boolean;
  children: ReactNode;
}) => {
  const { queries, send: sendAccess } = React.useView(ReadAccess, scope);
  const result = queries?.access ?? AsyncResult.initial();
  const refresh = useCallback(
    () => sendAccess(MemberRequiredMessage.Refresh()),
    [sendAccess],
  );
  useRefreshOnAuthChange(refresh);
  const { model, send } = React.useView(MemberModel, props);
  const settled = currentMemberResult(result);
  const denied = settled && !settled.allowed ? settled : undefined;
  const invitation = denied?.invitation;
  useInvitationExpirationClock(invitation ? [invitation] : []);
  const m = resolveMemberRequiredMessages(scope.locale, props.messages);
  if (AsyncResult.isFailure(result)) throw Cause.squash(result.cause);
  // A background refresh must not unmount an already authorized subtree.
  // The keyed gate cannot reuse the grant for another session or organization.
  if (AsyncResult.isSuccess(result) && result.value.allowed) {
    return <>{children}</>;
  }
  if (sessionWaiting || !denied)
    return <Loading label={m.member_required_loading} />;

  const details = memberAccessDetails(
    denied,
    props.organizationId,
    props.contactEmail,
  );
  const expired = invitation && memberInvitationExpired(invitation);
  const { accepting, error } = memberInvitationStatus(model, scope);
  return (
    <main className={classes.root}>
      <OrganizationAccessRequired
        organizationName={details.displayName}
        contactEmail={details.contactEmail}
        messages={props.messages}
        signInHref={props.signInHref}
        actions={
          invitation &&
          !expired && (
            <Button
              type="button"
              disabled={accepting}
              onClick={() =>
                send(
                  MemberRequiredMessage.AcceptPressed({
                    scope,
                    invitationId: invitation.id,
                    expiresAt: invitation.expiresAt,
                  }),
                )
              }
            >
              {accepting ? (
                <Loader2
                  className="animate-spin"
                  data-icon="inline-start"
                  aria-hidden="true"
                />
              ) : (
                <Check data-icon="inline-start" aria-hidden="true" />
              )}
              {accepting
                ? m.member_required_accepting_invite
                : m.member_required_accept_invite}
            </Button>
          )
        }
      >
        {invitation && (
          <p className={classes.notice}>
            {interpolate(
              expired
                ? m.member_required_invite_expired
                : m.member_required_invite_found,
              { organization: details.displayName },
            )}
          </p>
        )}
        {error !== undefined && (
          <p role="alert" className={classes.error}>
            {error || m.member_required_accept_error}
          </p>
        )}
      </OrganizationAccessRequired>
    </main>
  );
};
