import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { ChevronDown, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { useId, type ReactNode } from "react";
import { QRCode } from "@krak-stack/registry/qr-code/react";

import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input as TextInput } from "@/components/ui/input";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { googleLogoPaths } from "../google-logo.js";
import { PasswordInput } from "../password-input/react.js";
import { accountSecurityClasses as classes } from "../user-button/classes.js";
import { cn } from "../utils.js";
import {
  Input,
  Message,
  securityCopy,
  securityText,
  userSecuritySettingsBehaviours,
  userSecuritySettingsLayers,
  userSecuritySettingsOptions,
  type SecuritySection,
} from "./index.js";
import { securitySectionClasses as disclosure } from "./classes.js";
import { useSelfServiceIdentity } from "../user-button/self-service-react.js";
import type {
  UserSecuritySettingsDialogProps,
  UserSecuritySettingsProps,
} from "./schema.js";

export type { UserSecuritySettingsProps } from "./schema.js";

const SecurityModel = React.component(userSecuritySettingsOptions)
  .make(userSecuritySettingsBehaviours)
  .pipe(Component.provide(userSecuritySettingsLayers));

const readSecret = (data: FormData, name: string) => {
  const value = data.get(name);
  return Redacted.make(Schema.is(Schema.String)(value) ? value : "");
};

export const UserSecuritySettings = ({
  onClose,
  ...props
}: UserSecuritySettingsProps & { onClose: () => void }) => {
  const identity = useSelfServiceIdentity(props);
  if (!identity) return null;
  const { key, ...dialogProps } = identity;
  return (
    <UserSecuritySettingsFields key={key} {...dialogProps} onClose={onClose} />
  );
};

export const UserSecuritySettingsFields = ({
  onClose,
  ...props
}: UserSecuritySettingsDialogProps & { onClose: () => void }) => {
  const { model, queries, send } = React.useView(SecurityModel, props, { onEmit: onClose });
  const result = queries?.accounts ?? AsyncResult.initial();
  const accounts = AsyncResult.getOrElse(result, () => undefined);
  const accountsFailed = AsyncResult.isFailure(result);
  const m = securityCopy(props);
  const text = securityText(model, m);
  const codeId = useId();
  const busy = model.pending !== undefined;
  const credential = accounts?.find(
    ({ providerId }) => providerId === "credential",
  );
  const google = accounts?.find(
    ({ providerId }) => providerId === "google",
  );
  const enabled = model.twoFactorEnabled ?? props.twoFactorEnabled;
  const submit = (input: typeof Input.Type) => Message.Submit({ input });
  const reset = submit(Input.Reset());
  const password = (name: string, label: string, current = true) => (
    <PasswordInput
      name={name}
      label={label}
      required
      disabled={busy}
      autoComplete={current ? "current-password" : "new-password"}
      recovery={current ? { label: m.sign_in_forgot_password() } : undefined}
      onRecoveryRequested={current ? () => send(reset) : undefined}
    />
  );
  const form = (
    label: string,
    input: (fields: FormData) => typeof Input.Type,
    fields?: ReactNode,
  ) => (
    <form
      key={`${model.page}-${model.revision}`}
      className="grid w-full max-w-md gap-3"
      noValidate
      aria-busy={busy}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (busy) return;
        const fields = new FormData(event.currentTarget);
        event.currentTarget.reset();
        send(submit(input(fields)));
      }}
    >
      {fields}
      <Button type="submit" className="justify-self-start" disabled={busy}>
        {label}
      </Button>
    </form>
  );
  const possiblePassword = (fields: FormData) =>
    credential ? readSecret(fields, "password") : undefined;
  const action = (
    label: string,
    message: typeof Message.Type,
    disabled = busy,
  ) => (
    <Button
      type="button"
      variant="outline"
      disabled={disabled}
      onClick={() => send(message)}
    >
      {label}
    </Button>
  );
  const row = (
    icon: ReactNode,
    title: string,
    description: string,
    status?: string,
    connected = false,
    actions?: ReactNode,
  ) => (
    <div className={cn(classes.row, classes.card)}>
      <div className={classes.identity}>
        <span className={classes.icon}>{icon}</span>
        <div className="min-w-0">
          <div className={classes.label}>
            <p className="font-medium">{title}</p>
            {status && (
              <Badge variant={connected ? "default" : "secondary"}>
                {status}
              </Badge>
            )}
          </div>
          <p className={classes.description}>{description}</p>
        </div>
      </div>
      {actions && <div className={classes.actions}>{actions}</div>}
    </div>
  );
  const flow = (() => {
    switch (model.page) {
      case "overview":
        return null;
      case "change":
        return form(
          m.user_account_password_change_submit(),
          (fields) =>
            Input.Change({
              current: readSecret(fields, "current"),
              next: readSecret(fields, "next"),
            }),
          <>
            {password("current", m.user_account_current_password())}
            {password("next", m.user_account_new_password(), false)}
          </>,
        );
      case "revoke": {
        const account = model.account;
        return (
          account &&
          form(
            credential
              ? m.user_confirm_password()
              : m.user_account_confirm_revoke(),
            (fields) =>
              Input.Revoke({ account, password: possiblePassword(fields) }),
            credential && password("password", m.user_field_password()),
          )
        );
      }
      case "enable":
        return form(
          m.user_confirm_password(),
          (fields) => Input.Enable({ password: possiblePassword(fields) }),
          credential && password("password", m.user_field_password()),
        );
      case "verify": {
        if (!model.setup) return null;
        const setup = Redacted.value(model.setup);
        return (
          <div className="grid gap-4">
            <QRCode
              value={Redacted.make(setup.totpURI)}
              label={m.user_two_factor_scan_title()}
            />
            <p className="text-muted-foreground text-sm">
              {m.user_two_factor_scan_description()}
            </p>
            <ul className="grid gap-2 rounded-md border p-3 font-mono text-sm sm:grid-cols-2">
              {setup.backupCodes.map((code, index) => (
                <li key={index}>{code}</li>
              ))}
            </ul>
            <p className="text-muted-foreground text-sm">
              {m.user_two_factor_backup_codes_warning()}
            </p>
            {form(
              m.user_form_submit(),
              (fields) => Input.Verify({ code: readSecret(fields, "code") }),
              <Field>
                <FieldLabel htmlFor={codeId}>
                  {m.user_two_factor_code()}
                </FieldLabel>
                <TextInput
                  id={codeId}
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  disabled={busy}
                />
              </Field>,
            )}
          </div>
        );
      }
      case "reset":
        return action(
          model.resendSeconds > 0
            ? m.user_password_reset_countdown({ seconds: model.resendSeconds })
            : m.user_password_reset_resend(),
          reset,
          busy || model.resendSeconds > 0,
        );
    }
  })();
  const section = (
    id: SecuritySection,
    icon: ReactNode,
    title: string,
    description: string,
    status: string | undefined,
    active: boolean,
    overview: ReactNode,
  ) => {
    const open = model.section === id;
    return (
      <Collapsible
        className={disclosure.root}
        open={open}
        onOpenChange={(open) =>
          send(Message.SectionToggled({ section: id, open }))
        }
      >
        <CollapsibleTrigger
          className={disclosure.trigger}
          disabled={busy}
          aria-label={status ? `${title}: ${status}` : title}
        >
          <span className={classes.icon}>{icon}</span>
          <span className="min-w-0 flex-1">
            <span className={classes.label}>
              <span className="font-medium">{title}</span>
              {status && (
                <Badge variant={active ? "default" : "secondary"}>
                  {status}
                </Badge>
              )}
            </span>
            <span className={classes.description}>{description}</span>
          </span>
          <ChevronDown aria-hidden="true" className={disclosure.chevron} />
        </CollapsibleTrigger>
        <CollapsibleContent className={disclosure.panel}>
          {open && (
            <div className={disclosure.content}>
              {model.page !== "overview" && (
                <header className="grid gap-2">
                  <h3 className="font-medium">{text.title}</h3>
                  <p className={classes.description}>{text.description}</p>
                </header>
              )}
              {model.pending === "Reset" && (
                <p role="status">{m.user_password_reset_sending()}</p>
              )}
              {text.issue && <FieldError>{text.issue}</FieldError>}
              {text.notice && (
                <p role="status" className="text-sm">
                  {text.notice}
                </p>
              )}
              {model.page === "overview" ? overview : flow}
              {model.page !== "overview" && (
                <div>
                  {action(
                    model.page === "reset" &&
                      model.resetReturnPage !== "overview"
                      ? m.user_account_back()
                      : m.user_account_cancel(),
                    Message.Back(),
                  )}
                </div>
              )}
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    );
  };
  const accountStatus = accounts
    ? credential
      ? m.user_account_connected()
      : m.user_account_not_connected()
    : undefined;
  const loading = !accounts && (
    <p
      role={accountsFailed ? "alert" : "status"}
      className={classes.description}
    >
      {accountsFailed ? m.user_accounts_load_error() : m.user_loading()}
    </p>
  );
  return (
    <div className={classes.section}>
      <section className={disclosure.content}>
        <div className={classes.heading}>
          <h2 className={classes.title}>{m.user_accounts_title()}</h2>
          <p className={classes.description}>{m.user_accounts_description()}</p>
        </div>
        {row(
          <Mail aria-hidden="true" />,
          m.user_account_email_otp_title(),
          m.user_account_email_otp_description(),
          m.user_account_email_otp_status(),
          true,
        )}
        {section(
          "password",
          <KeyRound aria-hidden="true" />,
          m.user_account_password_title(),
          credential
            ? m.user_account_password_connected_description()
            : m.user_account_password_description(),
          accountStatus,
          Boolean(credential),
          !accounts ? (
            loading
          ) : credential ? (
            <div className={classes.actions}>
              {action(
                m.user_account_change(),
                Message.Open({ page: "change" }),
              )}
              {action(
                m.user_account_revoke(),
                Message.Open({ page: "revoke", account: credential }),
              )}
            </div>
          ) : (
            form(
              m.user_account_password_set(),
              (fields) =>
                Input.Set({ password: readSecret(fields, "password") }),
              password("password", m.user_account_new_password(), false),
            )
          ),
        )}
        {accounts &&
          (props.googleEnabled || google) &&
          section(
            "google",
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {googleLogoPaths.map((path) => (
                <path key={path.fill} {...path} />
              ))}
            </svg>,
            m.user_account_google_title(),
            m.user_account_google_description(),
            google
              ? m.user_account_connected()
              : m.user_account_not_connected(),
            Boolean(google),
            google
              ? action(
                  m.user_account_revoke(),
                  Message.Open({ page: "revoke", account: google }),
                )
              : action(m.user_account_google_connect(), submit(Input.Link())),
          )}
      </section>
      <hr className="border-border" />
      <section className={disclosure.content}>
        <div className={classes.heading}>
          <h2 className={classes.title}>{m.user_two_factor_title()}</h2>
          <p className={classes.description}>
            {m.user_two_factor_section_description()}
          </p>
        </div>
        {section(
          "twoFactor",
          <ShieldCheck aria-hidden="true" />,
          m.user_two_factor_authenticator_app(),
          m.user_two_factor_description(),
          enabled ? m.user_two_factor_enabled() : m.user_two_factor_disabled(),
          enabled,
          !accounts ? (
            loading
          ) : enabled ? (
            form(
              credential ? m.user_confirm_password() : m.user_form_submit(),
              (fields) => Input.Disable({ password: possiblePassword(fields) }),
              credential && password("password", m.user_field_password()),
            )
          ) : (
            <div>
              {action(
                m.user_two_factor_enable_submit(),
                credential
                  ? Message.Open({ page: "enable" })
                  : submit(Input.Enable({})),
              )}
            </div>
          ),
        )}
      </section>
    </div>
  );
};
