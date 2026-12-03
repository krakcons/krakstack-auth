import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { CopyValue } from "@krak-stack/registry/copy-value";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { Effect } from "effect";
import { Component, View } from "effect/ui";
import { AsyncResult, Atom } from "effect/reactivity";
import { Mail, ShieldAlert } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authSessionAtom, notifyAuthChange } from "../auth-provider/client.js";
import { authClientApi, authHttpClient } from "../auth-client-api.js";
import { useKrakstackAuth } from "../auth-provider/react.js";
import { emailDescription } from "../email-description.js";
import type { MemberRequiredMessages } from "../member-required/messages.js";
import { organizationAccessClasses as classes } from "./classes.js";
import {
  organizationAccessCopy,
  organizationAccountSwitchTarget,
  organizationAccessRequiredOptions,
  organizationAccessRequiredBehaviours,
  OrganizationAccessMessage,
  type organizationAccessViewProps,
} from "./index.js";
import { useModel } from "@krak-stack/registry/effect-ui-adapter/react";
import type { OrganizationAccessRequiredSharedProps } from "./schema.js";

export type OrganizationAccessRequiredProps = Omit<
  OrganizationAccessRequiredSharedProps,
  "messages"
> & {
  messages?: MemberRequiredMessages | undefined;
  children?: ReactNode;
  actions?: ReactNode;
};

const switchAccountAtom = Atom.family((baseUrl?: string) =>
  authClientApi(baseUrl).runtime.fn((onSignedOut: () => void) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) => client.auth.signOut({ payload: {} })),
      Effect.tap(() => Effect.sync(onSignedOut)),
    ),
  ),
);

const AccessModel = Component.define(organizationAccessRequiredOptions).make({
  ...organizationAccessRequiredBehaviours,
  view: () => View.text(""),
});

export const OrganizationAccessRequired = (
  props: OrganizationAccessRequiredProps,
) => (
  <OrganizationAccessRequiredView
    {...props}
    onSignedOut={(href) => {
      notifyAuthChange();
      window.location.replace(href);
    }}
  />
);

export const OrganizationAccessRequiredView = ({
  organizationName,
  contactEmail,
  signInHref,
  messages,
  children,
  actions,
  onSignedOut,
}: OrganizationAccessRequiredProps & {
  onSignedOut: (href: string) => void;
}) => {
  const auth = useKrakstackAuth();
  const locale = useKrakstackLocale(auth?.locale);
  const titleId = useId();
  const m = organizationAccessCopy({ organizationName, messages }, locale);
  const session = useAtomValue(authSessionAtom(auth?.baseUrl));
  const accountEmail = AsyncResult.getOrElse(session, () => null)?.user.email;
  const mutation = switchAccountAtom(auth?.baseUrl);
  const switchAccount = useAtomSet(mutation);
  const result = useAtomValue(mutation);
  const switchStatus = result.waiting
    ? "pending"
    : AsyncResult.isFailure(result)
      ? "failed"
      : "idle";
  const modelProps: typeof organizationAccessViewProps.Type = {
    organizationName,
    accountEmail,
    signInHref,
    switchStatus,
  };
  const switchTarget = organizationAccountSwitchTarget(modelProps);
  const { send } = useModel(AccessModel, modelProps, {
    onEmit: ({ signInHref }) => switchAccount(() => onSignedOut(signInHref)),
  });

  return (
    <section className={classes.root} aria-labelledby={titleId}>
      <Card>
        <CardHeader>
          <div className={classes.icon}>
            <ShieldAlert size={16} aria-hidden="true" />
          </div>
          <CardTitle>
            <h2 id={titleId}>{m.member_required_title}</h2>
          </CardTitle>
          <CardDescription>{m.description}</CardDescription>
        </CardHeader>
        <CardContent className={classes.content}>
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
          {switchStatus === "failed" && (
            <p role="alert" className={classes.error}>
              {m.member_required_switch_error}
            </p>
          )}
        </CardContent>
        <CardFooter className={classes.footer}>
          {accountEmail && (
            <p className={classes.account}>
              {emailDescription(m.member_required_signed_in_as, accountEmail)}
            </p>
          )}
          {accountEmail && signInHref && (
            <Button
              type="button"
              className={classes.switchAccount}
              disabled={!switchTarget}
              onClick={() => {
                if (switchTarget)
                  send(
                    OrganizationAccessMessage.SwitchPressed({
                      hasAccount: true,
                    }),
                  );
              }}
            >
              {m.member_required_switch_account}
            </Button>
          )}
          {actions}
        </CardFooter>
      </Card>
    </section>
  );
};
