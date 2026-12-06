import { CopyValue } from "@krak-stack/registry/copy-value";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { AsyncResult } from "effect/reactivity";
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
import { SignOut } from "../auth-provider/index.js";
import { AuthProviderProps } from "../auth-provider/schema.js";
import { useAuth, useSession } from "../auth-provider/react.js";
import { emailDescription } from "../email-description.js";
import type { MemberRequiredMessages } from "../member-required/messages.js";
import { organizationAccessClasses as classes } from "./classes.js";
import {
  organizationAccessCopy,
  organizationAccountSwitchTarget,
  OrganizationAccessStatus,
  type organizationAccessViewProps,
} from "./index.js";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import type { OrganizationAccessRequiredSharedProps } from "./schema.js";

export type OrganizationAccessRequiredProps = Omit<
  OrganizationAccessRequiredSharedProps,
  "messages"
> & {
  messages?: MemberRequiredMessages | undefined;
  children?: ReactNode;
  actions?: ReactNode;
};

const SwitchMessage = UiSchema.TaggedEnum({
  Requested: { signInHref: Schema.String },
  Succeeded: { signInHref: Schema.String },
  Failed: {},
}).annotate({ identifier: "OrganizationAccessSwitchMessage" });
const SwitchEvent = UiSchema.TaggedEnum({
  SignedOut: { signInHref: Schema.String },
}).annotate({ identifier: "OrganizationAccessSwitchEvent" });
const AccessModel = React.component({
  name: "OrganizationAccessSwitch",
  props: Schema.Struct({ baseUrl: AuthProviderProps.fields.baseUrl }).annotate({
    identifier: "OrganizationAccessSwitchProps",
  }),
  model: OrganizationAccessStatus,
  message: SwitchMessage,
  events: SwitchEvent,
  restore: false,
})
  .make({
    init: (): typeof OrganizationAccessStatus.Type => "idle",
    update: {
      Requested: ($, { signInHref }) =>
        $.model === "pending"
          ? $.model
          : $.set("pending").run(
              SignOut.make({ baseUrl: $.props.baseUrl }).pipe(
                Command.match({
                  onSuccess: () => SwitchMessage.Succeeded({ signInHref }),
                  onFailure: () => SwitchMessage.Failed(),
                }),
              ),
            ),
      Succeeded: ($, { signInHref }) =>
        $.set("idle").emit(SwitchEvent.SignedOut({ signInHref })),
      Failed: () => "failed",
    },
  })
  .pipe(Component.provide(SignOut.live));

export const OrganizationAccessRequired = (
  props: OrganizationAccessRequiredProps,
) => (
  <OrganizationAccessRequiredView
    {...props}
    onSignedOut={(href) => {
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
  const auth = useAuth();
  const locale = useKrakstackLocale(auth?.locale);
  const titleId = useId();
  const m = organizationAccessCopy({ organizationName, messages }, locale);
  const session = useSession();
  const accountEmail = AsyncResult.getOrElse(session, () => null)?.user.email;
  const { model: switchStatus, send } = React.useView(
    AccessModel,
    { baseUrl: auth?.baseUrl },
    {
      onEmit: ({ signInHref }) => onSignedOut(signInHref),
    },
  );
  const modelProps: typeof organizationAccessViewProps.Type = {
    organizationName,
    accountEmail,
    signInHref,
    switchStatus,
  };
  const switchTarget = organizationAccountSwitchTarget(modelProps);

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
                  send(SwitchMessage.Requested({ signInHref: switchTarget }));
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
