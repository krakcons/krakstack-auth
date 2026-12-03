import {
  useAtomRefresh,
  useAtomSet,
  useAtomSuspense,
} from "@effect/atom-react";
import { Cause, Effect, Schema } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import { Check, Loader2 } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";

import { notifyAuthSessionChange } from "../auth-provider/events.js";
import { useRefreshOnAuthChange } from "../use-refresh-on-auth-change.js";
import { authClientApi, authHttpClient } from "../auth-client-api.js";
import { OrganizationAccessRequired } from "../organization-access-required/react.js";
import {
  resolveMemberRequiredMessages as labels,
  interpolate,
  type MemberRequiredMessages,
} from "./messages.js";
import {
  runRefreshAuthSession,
  type KrakstackAuthLocale,
  useAuth,
  useSession,
} from "../auth-provider/react.js";
import { AuthForbidden } from "../../auth/schema.js";
import type { OrganizationEmail } from "../../schema.js";
import {
  isInvitationExpired,
  useInvitationExpirationClock,
} from "../invitation-expiration.js";

export type { MemberRequiredMessages } from "./messages.js";

export type MemberRequiredProps = {
  organizationId: string;
  contactEmail?: string | undefined;
  signInHref?: string | undefined;
  children?: ReactNode;
  messages?: MemberRequiredMessages | undefined;
};

type Invitation = {
  id: string;
  status: string;
  expiresAt: Date | string;
  organizationId: string;
  organization?: { name?: string | null } | null;
  organizationName?: string | null | undefined;
};
type FullOrganization = {
  id: string;
  name: string;
  slug: string;
  displayName: string;
  contactEmail?: string | null;
  emails?: ReadonlyArray<OrganizationEmail> | undefined;
  logo: string | null;
  icon: string | null;
};

const invitationMatches = (invitation: Invitation, organizationId: string) =>
  invitation.status === "pending" &&
  invitation.organizationId === organizationId;

const organizationContactEmail = (
  organization: FullOrganization | null,
  fallback: string | undefined,
) =>
  organization?.contactEmail ??
  organization?.emails?.[0]?.email ??
  fallback ??
  null;

const organizationDisplayName = (
  invitation: Invitation | null,
  organization: FullOrganization | null,
  fallback: string,
) =>
  organization?.displayName ??
  organization?.name ??
  invitation?.organization?.name ??
  invitation?.organizationName ??
  fallback;

type AccessResult =
  | { allowed: true }
  | {
      allowed: false;
      invitation: Invitation | null;
      organization: FullOrganization | null;
    };

const acceptInvitationAtom = Atom.family((baseUrl?: string) =>
  authClientApi(baseUrl).runtime.fn(
    ({
      invitationId,
      organizationId,
      onFailure,
      onSuccess,
    }: {
      invitationId: string;
      organizationId: string;
      onFailure: (cause: unknown) => void;
      onSuccess: () => void;
    }) =>
      Effect.gen(function* () {
        const client = yield* authHttpClient(baseUrl);
        yield* client.auth.organizationAcceptInvitation({
          payload: { invitationId },
        });
        yield* client.auth
          .organizationSetActive({ payload: { organizationId } })
          .pipe(Effect.catchCause(() => Effect.void));
        yield* runRefreshAuthSession(baseUrl);
      }).pipe(
        Effect.match({
          onFailure,
          onSuccess,
        }),
      ),
  ),
);

const organizationProfileAtom = Atom.family((baseUrl?: string) =>
  Atom.family((key: string) => {
    const ProfileKey = Schema.fromJsonString(
      Schema.Struct({
        locale: Schema.optional(Schema.Literals(["en", "fr"])),
        organizationId: Schema.String,
      }),
    );
    const { locale, organizationId } = Schema.decodeSync(ProfileKey)(key);
    const query = locale ? { organizationId, locale } : { organizationId };

    return authClientApi(baseUrl).query(
      "authExtra",
      "getOrganizationPublicProfile",
      {
        query,
        timeToLive: "5 minutes",
        serializationKey: `member-organization-profile:${key}`,
      },
    );
  }),
);

const invitationsAtom = Atom.family((baseUrl?: string) =>
  Atom.family((accessKey: string) =>
    authClientApi(baseUrl).query("auth", "organizationListUserInvitations", {
      query: {},
      serializationKey: `member-invitations:${accessKey}`,
    }),
  ),
);

const accessAtom = Atom.family((baseUrl?: string) =>
  Atom.family((key: string) => {
    const AccessKey = Schema.fromJsonString(
      Schema.Struct({
        baseUrl: Schema.optional(Schema.String),
        locale: Schema.optional(Schema.Literals(["en", "fr"])),
        organizationId: Schema.String,
        userId: Schema.optional(Schema.String),
      }),
    );
    const { locale, organizationId } = Schema.decodeSync(AccessKey)(key);

    return Atom.optimistic(
      Atom.keepAlive(
        authClientApi(baseUrl).runtime.atom((get) =>
          Effect.gen(function* () {
            const client = yield* authHttpClient(baseUrl);
            const allowed = yield* client.auth
              .organizationSetActive({ payload: { organizationId } })
              .pipe(
                Effect.as(true),
                Effect.catchIf(
                  (error) => error instanceof AuthForbidden,
                  () => Effect.succeed(false),
                ),
              );

            if (allowed) {
              yield* Effect.sync(notifyAuthSessionChange);
              return { allowed: true } satisfies AccessResult;
            }

            const profileKey = JSON.stringify({ locale, organizationId });
            const { organization, invitations } = yield* Effect.all(
              {
                organization: get
                  .result(organizationProfileAtom(baseUrl)(profileKey), {
                    suspendOnWaiting: true,
                  })
                  .pipe(
                    Effect.matchCause({
                      onFailure: () => null,
                      onSuccess: (value) => value,
                    }),
                  ),
                invitations: get.result(invitationsAtom(baseUrl)(key), {
                  suspendOnWaiting: true,
                }),
              },
              { concurrency: "unbounded" },
            );

            return {
              allowed: false,
              organization,
              invitation:
                invitations.find((item) =>
                  invitationMatches(item, organizationId),
                ) ?? null,
            } satisfies AccessResult;
          }),
        ),
      ),
    );
  }),
);

const accessAtomKey = ({
  baseUrl,
  locale,
  organizationId,
  userId,
}: {
  baseUrl?: string | undefined;
  locale?: KrakstackAuthLocale | undefined;
  organizationId: string;
  userId?: string | undefined;
}) =>
  JSON.stringify({
    baseUrl,
    locale,
    organizationId,
    userId,
  });

export function MemberRequired({
  organizationId,
  contactEmail,
  children,
  messages,
  signInHref,
}: MemberRequiredProps) {
  const auth = useAuth();
  const baseUrl = auth?.baseUrl;
  const locale = auth?.locale;
  const sessionResult = useSession();
  if (AsyncResult.isInitial(sessionResult)) {
    return <Loader2 className="size-5 animate-spin" aria-hidden="true" />;
  }
  if (AsyncResult.isFailure(sessionResult))
    throw Cause.squash(sessionResult.cause);
  const session = sessionResult.value;
  const userId = session?.user.id;
  const currentAccessKey = accessAtomKey({
    baseUrl,
    locale,
    organizationId,
    userId,
  });
  return (
    <MemberRequiredGate
      accessKey={currentAccessKey}
      baseUrl={baseUrl}
      contactEmail={contactEmail}
      locale={locale}
      messages={messages}
      organizationId={organizationId}
      signInHref={signInHref}
    >
      {children}
    </MemberRequiredGate>
  );
}

function MemberRequiredGate({
  accessKey,
  baseUrl,
  contactEmail,
  children,
  locale,
  messages,
  organizationId,
  signInHref,
}: {
  accessKey: string;
  baseUrl?: string | undefined;
  contactEmail?: string | undefined;
  children?: ReactNode;
  locale?: KrakstackAuthLocale | undefined;
  messages?: MemberRequiredMessages | undefined;
  organizationId: string;
  signInHref?: string | undefined;
}) {
  const m = labels(locale, messages);
  const queryAtom = accessAtom(baseUrl)(accessKey);
  const refreshInvitations = useAtomRefresh(
    invitationsAtom(baseUrl)(accessKey),
  );
  const refreshAccess = useAtomRefresh(queryAtom);
  useRefreshOnAuthChange(() => {
    refreshInvitations();
    refreshAccess();
  });
  const accessResult = useAtomSuspense(queryAtom, {
    suspendOnWaiting: false,
  });
  const acceptInvitationMutation = useAtomSet(acceptInvitationAtom(baseUrl));
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const access = accessResult.value;
  const invitationNow = useInvitationExpirationClock(
    access.allowed || !access.invitation ? [] : [access.invitation],
  );

  if (access.allowed) return <>{children}</>;

  const { invitation, organization } = access;
  const invitationExpired = invitation
    ? isInvitationExpired(invitation, invitationNow)
    : false;

  const displayName = organizationDisplayName(
    invitation,
    organization,
    organizationId,
  );
  const resolvedContactEmail = organizationContactEmail(
    organization,
    contactEmail,
  );

  const acceptInvitation = () => {
    if (!invitation || isInvitationExpired(invitation)) return;
    setAccepting(true);
    setError(null);

    acceptInvitationMutation({
      invitationId: invitation.id,
      organizationId: invitation.organizationId,
      onFailure: (cause) => {
        setAccepting(false);
        setError(
          cause instanceof Error && cause.message
            ? cause.message
            : m.member_required_accept_error,
        );
      },
      onSuccess: () => {
        setAccepting(false);
      },
    });
  };

  return (
    <main className="relative grid min-h-screen place-items-center px-6 py-10">
      <OrganizationAccessRequired
        organizationName={displayName}
        contactEmail={resolvedContactEmail ?? undefined}
        messages={messages}
        signInHref={signInHref}
        actions={
          invitation && !invitationExpired ? (
            <Button onClick={acceptInvitation} disabled={accepting}>
              {accepting ? (
                <Loader2 className="animate-spin" data-icon="inline-start" />
              ) : (
                <Check data-icon="inline-start" />
              )}
              {accepting
                ? m.member_required_accepting_invite
                : m.member_required_accept_invite}
            </Button>
          ) : null
        }
      >
        {invitation && (
          <p className="text-muted-foreground text-sm">
            {interpolate(
              invitationExpired
                ? m.member_required_invite_expired
                : m.member_required_invite_found,
              { organization: displayName },
            )}
          </p>
        )}
        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
      </OrganizationAccessRequired>
    </main>
  );
}
