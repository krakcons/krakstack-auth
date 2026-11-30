import { useAtomSet, useAtomSuspense, useAtomValue } from "@effect/atom-react";
import { Effect, Schema } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import { Check, Loader2, Mail, ShieldAlert } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { CopyValue } from "@krak-stack/registry/copy-value";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { authSessionAtom, notifyAuthChange, refreshOnAuthChange } from "./auth-atoms.js";
import { authClientApi, authHttpClient } from "./auth-client-api.js";
import { emailDescription } from "./email-description.js";
import { type KrakstackAuthLocale, useKrakstackAuth } from "./auth-provider.js";
import { AuthForbidden } from "../auth/schema.js";
import type { OrganizationEmail } from "../schema.js";
import { isInvitationExpired, useInvitationExpirationClock } from "./invitation-expiration.js";

const defaultMessages = {
  en: {
    member_required_title: "Organization access required",
    member_required_description: "You need organization access to continue.",
    member_required_org_description:
      "You do not have access to this organization.",
    member_required_no_permission:
      "Your account is signed in, but it does not have access to this organization.",
    member_required_invite_found:
      "You have a pending invitation to {organization}. Accept it to continue.",
    member_required_invite_expired:
      "Your invitation to {organization} has expired. Contact the organization administrator for a new invitation.",
    member_required_accept_invite: "Accept invitation",
    member_required_accepting_invite: "Accepting...",
    member_required_accept_error: "Could not accept the invitation.",
    member_required_contact: "Contact the organization administrator",
    member_required_support_email: "Contact email",
    member_required_contact_description:
      "If you need access, ask the organization administrator to check your account or send you an invitation.",
    member_required_copy_email: "Copy email",
    member_required_copied_email: "Copied email",
    member_required_signed_in_as: "You’re signed in as {email}.",
    member_required_switch_account: "Switch account",
    member_required_switch_error: "We couldn’t sign you out. Try switching accounts again.",
  },
  fr: {
    member_required_title: "Accès à l'organisation requis",
    member_required_description: "Vous devez disposer d'un accès à l'organisation pour continuer.",
    member_required_org_description:
      "Vous n’avez pas accès à cette organisation.",
    member_required_no_permission:
      "Votre compte est connecté, mais il ne dispose pas d'un accès à cette organisation.",
    member_required_invite_found:
      "Vous avez une invitation en attente pour {organization}. Acceptez-la pour continuer.",
    member_required_invite_expired:
      "Votre invitation pour {organization} a expiré. Contactez l'administrateur de l'organisation pour obtenir une nouvelle invitation.",
    member_required_accept_invite: "Accepter l'invitation",
    member_required_accepting_invite: "Acceptation...",
    member_required_accept_error: "Impossible d'accepter l'invitation.",
    member_required_contact: "Contacter l’administrateur de l’organisation",
    member_required_support_email: "Courriel de contact",
    member_required_contact_description:
      "Si vous avez besoin d’un accès, demandez à l’administrateur de l’organisation de vérifier votre compte ou de vous envoyer une invitation.",
    member_required_copy_email: "Copier l'e-mail",
    member_required_copied_email: "E-mail copié",
    member_required_signed_in_as: "Vous êtes connecté avec l’adresse {email}.",
    member_required_switch_account: "Changer de compte",
    member_required_switch_error: "Nous n’avons pas pu vous déconnecter. Réessayez de changer de compte.",
  },
} as const;

type MemberRequiredLabels = Record<keyof (typeof defaultMessages)["en"], string>;

export type MemberRequiredMessages = Partial<MemberRequiredLabels>;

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

const interpolate = (value: string, params?: Record<string, string>) =>
  Object.entries(params ?? {}).reduce(
    (current, [key, replacement]) => current.replace(`{${key}}`, replacement),
    value,
  );

const labels = (
  locale: KrakstackAuthLocale | undefined,
  overrides: MemberRequiredMessages | undefined,
) => ({
  ...(locale === "fr" ? defaultMessages.fr : defaultMessages.en),
  ...overrides,
});

const invitationMatches = (invitation: Invitation, organizationId: string) =>
  invitation.status === "pending" && invitation.organizationId === organizationId;

const organizationContactEmail = (
  organization: FullOrganization | null,
  fallback: string | undefined,
) => organization?.contactEmail ?? organization?.emails?.[0]?.email ?? fallback ?? null;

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
    (
      {
        invitationId,
        organizationId,
        onFailure,
        onSuccess,
      }: {
        invitationId: string;
        organizationId: string;
        onFailure: (cause: unknown) => void;
        onSuccess: () => void;
      },
      get,
    ) =>
      Effect.gen(function* () {
        const client = yield* authHttpClient(baseUrl);
        yield* client.auth.organizationAcceptInvitation({
          payload: { invitationId },
        });
        yield* client.auth
          .organizationSetActive({ payload: { organizationId } })
          .pipe(Effect.catchCause(() => Effect.void));
        get.refresh(authSessionAtom(baseUrl));
        yield* get.result(authSessionAtom(baseUrl), {
          suspendOnWaiting: true,
        });
        yield* Effect.sync(notifyAuthChange);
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

    return authClientApi(baseUrl).query("authExtra", "getOrganizationPublicProfile", {
      query,
      timeToLive: "5 minutes",
      serializationKey: `member-organization-profile:${key}`,
    });
  }),
);

const invitationsAtom = Atom.family((baseUrl?: string) =>
  Atom.family((accessKey: string) =>
    authClientApi(baseUrl)
      .query("auth", "organizationListUserInvitations", {
        query: {},
        serializationKey: `member-invitations:${accessKey}`,
      })
      .pipe(refreshOnAuthChange),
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
              get.refresh(authSessionAtom(baseUrl));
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
                invitations.find((item) => invitationMatches(item, organizationId)) ?? null,
            } satisfies AccessResult;
          }),
        ),
      ),
    ).pipe(refreshOnAuthChange);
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
  const auth = useKrakstackAuth();
  const baseUrl = auth?.baseUrl;
  const locale = auth?.locale;
  const session = useAtomSuspense(authSessionAtom(baseUrl), {
    suspendOnWaiting: false,
  }).value;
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
  const invitationExpired = invitation ? isInvitationExpired(invitation, invitationNow) : false;

  const displayName = organizationDisplayName(invitation, organization, organizationId);
  const resolvedContactEmail = organizationContactEmail(organization, contactEmail);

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
          cause instanceof Error && cause.message ? cause.message : m.member_required_accept_error,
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
              {accepting ? m.member_required_accepting_invite : m.member_required_accept_invite}
            </Button>
          ) : null
        }
      >
        {invitation && (
          <p className="text-muted-foreground text-sm">
            {interpolate(
              invitationExpired ? m.member_required_invite_expired : m.member_required_invite_found,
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

export type OrganizationAccessRequiredProps = {
  organizationName: string;
  contactEmail?: string | undefined;
  signInHref?: string | undefined;
  messages?: MemberRequiredMessages | undefined;
  children?: ReactNode;
  actions?: ReactNode;
};

const switchAccountAtom = Atom.family((baseUrl?: string) =>
  authClientApi(baseUrl).runtime.fn((signInHref: string) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) => client.auth.signOut({ payload: {} })),
      Effect.tap(() =>
        Effect.sync(() => {
          notifyAuthChange();
          window.location.replace(signInHref);
        }),
      ),
    ),
  ),
);

export function OrganizationAccessRequired({
  organizationName,
  contactEmail,
  signInHref,
  messages,
  children,
  actions,
}: OrganizationAccessRequiredProps) {
  const auth = useKrakstackAuth();
  const locale = auth?.locale;
  const m = labels(locale, messages);
  const session = useAtomSuspense(authSessionAtom(auth?.baseUrl)).value;
  const mutation = switchAccountAtom(auth?.baseUrl);
  const switchAccount = useAtomSet(mutation);
  const result = useAtomValue(mutation);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <div className="bg-destructive/10 text-destructive mb-2 flex size-10 items-center justify-center rounded-md">
          <ShieldAlert />
        </div>
        <CardTitle>{m.member_required_title}</CardTitle>
        <CardDescription>
          {interpolate(m.member_required_org_description, {
            organization: organizationName,
          })}
          {" "}
          {m.member_required_contact_description}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {children}
        {contactEmail && (
          <CopyValue
            showLabel
            icon={Mail}
            value={contactEmail}
            label={m.member_required_support_email}
            locale={locale}
          />
        )}
        {AsyncResult.isFailure(result) && (
          <p role="alert" className="text-destructive text-sm">
            {m.member_required_switch_error}
          </p>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        {session && (
          <p className="text-muted-foreground w-full text-sm wrap-anywhere">
            {emailDescription(m.member_required_signed_in_as, session.user.email)}
          </p>
        )}
        {session && signInHref && (
          <Button
            className="w-full"
            disabled={result.waiting}
            onClick={() => switchAccount(signInHref)}
          >
            {m.member_required_switch_account}
          </Button>
        )}
        {actions}
      </CardFooter>
    </Card>
  );
}
