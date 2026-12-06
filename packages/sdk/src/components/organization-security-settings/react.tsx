import { CopyButton } from "@krak-stack/registry/copy-button";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { Component } from "effect/ui";
import { AsyncResult } from "effect/reactivity";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ChevronDownIcon,
  KeyRoundIcon,
  LinkIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useAuth, useStandaloneAuthQueries } from "../auth-provider/view.js";
import { organizationScope } from "../organization-scope.js";
import { ssoCardClasses as card } from "./classes.js";
import {
  organizationSecuritySettingsBehaviours,
  organizationSecuritySettingsOptions,
  ssoCopy,
  ssoLayers,
  ssoScope,
  ssoSectionOpen,
  ssoSubmission,
} from "./index.js";
import {
  Message,
  SsoOperation,
  type Model,
  type OrganizationSecuritySettingsProps,
  type ScopedSsoSettingsProps,
  type SsoSection,
} from "./schema.js";
export type { OrganizationSecuritySettingsProps } from "./schema.js";

const SsoSettingsCard = ({
  title,
  description,
  icon,
  open,
  onOpenChange,
  children,
}: {
  title: string;
  description?: ReactNode;
  icon: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}) => {
  const header = (
    <>
      <span className={card.icon}>{icon}</span>
      <span className={card.text}>
        <span className={card.title}>{title}</span>
        {description}
      </span>
    </>
  );

  if (open === undefined) {
    return <div className={`${card.root} ${card.header}`}>{header}</div>;
  }

  return (
    <Collapsible className={card.root} open={open} onOpenChange={onOpenChange}>
      <CollapsibleTrigger className={`group ${card.header} ${card.trigger}`}>
        {header}
        <ChevronDownIcon className={card.chevron} aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent keepMounted className={card.panel}>
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
};

const SettingsModel = React.component(organizationSecuritySettingsOptions)
  .make(organizationSecuritySettingsBehaviours)
  .pipe(Component.provide(ssoLayers));

export const OrganizationSecuritySettings = (
  props: OrganizationSecuritySettingsProps = {},
) => {
  const auth = useAuth();
  const locale = useKrakstackLocale(props.locale ?? auth?.locale);
  const session = auth
    ? AsyncResult.getOrElse(auth.sessionResult, () => null)
    : null;
  const { baseUrl, organizationId } = organizationScope(props, {
    baseUrl: auth?.baseUrl,
    session,
  });
  const { model } = useStandaloneAuthQueries({
    baseUrl,
    organizationId,
    loadSession: false,
    loadActiveOrganization:
      !props.organizationId && organizationId !== undefined,
  });
  const active = AsyncResult.getOrElse(model.activeOrganization, () => null);
  const scope = ssoScope(props, auth?.baseUrl, session, active);
  return scope ? (
    <Settings
      key={JSON.stringify([
        scope.baseUrl,
        scope.organizationId,
        session?.user.id,
      ])}
      {...props}
      {...scope}
      locale={locale}
    />
  ) : null;
};

const Settings = (props: ScopedSsoSettingsProps) => {
  const { model, send } = React.useView(SettingsModel, props);
  const m = ssoCopy(props);
  if (model.connection === undefined)
    return model.loadFailed ? (
      <FieldError>{m.sso_load_error()}</FieldError>
    ) : (
      <p role="status">{m.sso_loading()}</p>
    );
  return (
    <OrganizationSsoForm
      key={model.connection?.providerId ?? "new"}
      {...{ model, send, m, connection: model.connection }}
    />
  );
};

const OrganizationSsoForm = ({
  model,
  send,
  m,
  connection,
}: {
  model: typeof Model.Type;
  send: (message: typeof Message.Type) => void;
  m: ReturnType<typeof ssoCopy>;
  connection: Exclude<typeof Model.Type.connection, undefined>;
}) => {
  const fieldId = useId();
  const [dirtyVersion, setDirtyVersion] = useState<number>();
  const dirty = model.version === dirtyVersion;
  const { confirmingRemoval, failed } = model;
  const setConfirmingRemoval = (open: boolean) =>
    send(Message.ConfirmRemoval({ open }));
  const request = (operation: typeof SsoOperation.Type) =>
    send(Message.Requested({ operation }));
  const disclosure = (section: typeof SsoSection.Type) => ({
    open: ssoSectionOpen(model, section),
    onOpenChange: (open: boolean) =>
      send(Message.SectionToggled({ section, open })),
  });
  const removeButton = useRef<HTMLButtonElement>(null);
  const restoreRemovalFocus = useRef(false);
  useLayoutEffect(() => {
    if (!confirmingRemoval && restoreRemovalFocus.current) {
      restoreRemovalFocus.current = false;
      removeButton.current?.focus();
    }
  }, [confirmingRemoval]);
  const busy = model.pending !== undefined;
  const enabled = model.optimisticEnabled ?? connection?.enabled ?? false;
  const callbackUrl = connection?.callbackURL;
  return (
    <>
      {confirmingRemoval ? (
        <section
          aria-label={m.sso_remove_title()}
          className="flex flex-col gap-4"
        >
          <div className="space-y-2">
            <h2 className="text-base font-medium">{m.sso_remove_title()}</h2>
            <p className="text-muted-foreground text-sm">
              {m.sso_remove_warning()}
            </p>
          </div>
          {failed ? <FieldError>{m.sso_action_error()}</FieldError> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              autoFocus
              variant="outline"
              disabled={busy}
              onClick={() => {
                // Restore focus after React has made the settings visible,
                // before the dialog handles the removed confirmation button.
                restoreRemovalFocus.current = true;
                setConfirmingRemoval(false);
              }}
            >
              {m.sso_cancel()}
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => request(SsoOperation.Remove())}
            >
              {m.sso_remove_confirm()}
            </Button>
          </div>
        </section>
      ) : null}
      <section
        className={confirmingRemoval ? "hidden" : "flex min-w-0 flex-col gap-4"}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm leading-none font-medium">
              {m.sso_settings_title()}
            </h2>
            {connection ? (
              <Badge variant={enabled ? "default" : "secondary"} role="status">
                {enabled ? m.sso_status_enabled() : m.sso_status_disabled()}
              </Badge>
            ) : null}
          </div>
          <p className="text-muted-foreground text-sm">
            {m.sso_settings_description()}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <SsoSettingsCard
            title={m.sso_connection_details()}
            icon={<KeyRoundIcon className="size-5" aria-hidden="true" />}
            {...disclosure("connection")}
            description={
              connection ? (
                <span className={`${card.description} break-all`}>
                  {connection.domain}
                </span>
              ) : null
            }
          >
            <form
              className="flex flex-col gap-4"
              key={model.version}
              aria-busy={model.pending === "Save"}
              noValidate
              onChange={(event) => {
                const data = new FormData(event.currentTarget);
                const changed =
                  (!connection &&
                    Boolean(data.get("issuer") || data.get("domain"))) ||
                  data.get("clientId") !== (connection?.clientId ?? "") ||
                  Boolean(data.get("clientSecret"));
                setDirtyVersion(changed ? model.version : undefined);
              }}
              onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                if (busy || !dirty) return;
                send(
                  ssoSubmission(
                    Object.fromEntries(new FormData(event.currentTarget)),
                    connection,
                  ),
                );
              }}
            >
              <fieldset disabled={busy} className="contents">
                <Field>
                  <FieldLabel htmlFor={`${fieldId}-issuer`}>
                    {m.sso_issuer()}
                  </FieldLabel>
                  <Input
                    id={`${fieldId}-issuer`}
                    name="issuer"
                    defaultValue={connection?.issuer ?? ""}
                    disabled={Boolean(connection)}
                    placeholder="https://accounts.google.com"
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${fieldId}-domain`}>
                    {m.sso_domain()}
                  </FieldLabel>
                  <Input
                    id={`${fieldId}-domain`}
                    name="domain"
                    defaultValue={connection?.domain ?? ""}
                    disabled={Boolean(connection)}
                    placeholder="example.com"
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${fieldId}-client-id`}>
                    {m.sso_client_id()}
                  </FieldLabel>
                  <Input
                    id={`${fieldId}-client-id`}
                    name="clientId"
                    defaultValue={connection?.clientId ?? ""}
                    autoComplete="off"
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${fieldId}-client-secret`}>
                    {m.sso_client_secret()}
                  </FieldLabel>
                  <Input
                    id={`${fieldId}-client-secret`}
                    name="clientSecret"
                    type="password"
                    required={!connection}
                    autoComplete="new-password"
                    aria-describedby={
                      connection ? `${fieldId}-secret-description` : undefined
                    }
                  />
                  {connection && (
                    <FieldDescription id={`${fieldId}-secret-description`}>
                      {m.sso_secret_unchanged()}
                    </FieldDescription>
                  )}
                </Field>
                <p className="text-muted-foreground text-sm">
                  {connection ? m.sso_update_help() : m.sso_save_help()}
                </p>
                <Button
                  type="submit"
                  className="self-start"
                  disabled={!dirty || busy}
                >
                  {m.sso_save()}
                </Button>
              </fieldset>
            </form>
          </SsoSettingsCard>
          {connection ? (
            <>
              {callbackUrl ? (
                <SsoSettingsCard
                  title={m.sso_callback_step()}
                  icon={<LinkIcon className="size-5" aria-hidden="true" />}
                  {...disclosure("callback")}
                  description={
                    <span className={card.description}>
                      {m.sso_callback_help()}
                    </span>
                  }
                >
                  <div className="flex flex-col gap-2">
                    <label
                      className="text-muted-foreground text-sm"
                      htmlFor="sso-callback"
                    >
                      {m.sso_callback()}
                    </label>
                    <div className="flex min-w-0 gap-2">
                      <Input id="sso-callback" readOnly value={callbackUrl} />
                      <CopyButton value={callbackUrl} />
                    </div>
                  </div>
                </SsoSettingsCard>
              ) : null}
              <SsoSettingsCard
                title={m.sso_domain_verification()}
                icon={<ShieldCheckIcon className="size-5" aria-hidden="true" />}
                {...(connection.domainVerified
                  ? {}
                  : disclosure("verification"))}
                description={
                  <Badge
                    variant={
                      connection.domainVerified ? "default" : "secondary"
                    }
                    className="mt-1"
                  >
                    {connection.domainVerified
                      ? m.sso_verified()
                      : m.sso_unverified()}
                  </Badge>
                }
              >
                {!connection.domainVerified && connection.verificationToken ? (
                  <>
                    <p className="text-muted-foreground text-sm">
                      {m.sso_dns_help()}
                    </p>
                    <dl className="mt-3 grid gap-2 text-sm">
                      <dt>{m.sso_dns_name()}</dt>
                      <dd className="bg-muted/50 flex min-w-0 items-center gap-2 rounded-md border p-2 text-sm">
                        <code className="min-w-0 flex-1 break-all">
                          {connection.verificationName}
                        </code>
                        <CopyButton value={connection.verificationName} />
                      </dd>
                      <dt>{m.sso_dns_value()}</dt>
                      <dd className="bg-muted/50 flex min-w-0 items-center gap-2 rounded-md border p-2 text-sm">
                        <code className="min-w-0 flex-1 break-all">
                          {connection.verificationToken}
                        </code>
                        <CopyButton value={connection.verificationToken} />
                      </dd>
                    </dl>
                    <Button
                      className="mt-3"
                      disabled={busy}
                      onClick={() => request(SsoOperation.Verify())}
                    >
                      {m.sso_verify()}
                    </Button>
                  </>
                ) : null}
              </SsoSettingsCard>
            </>
          ) : null}
        </div>
        {connection ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant={enabled ? "outline" : "default"}
              disabled={busy || !connection.domainVerified}
              onClick={() =>
                request(SsoOperation.Enable({ enabled: !enabled }))
              }
            >
              {enabled ? m.sso_disable() : m.sso_enable()}
            </Button>
            <Button
              ref={removeButton}
              variant="destructive"
              disabled={busy}
              onClick={() => setConfirmingRemoval(true)}
            >
              {m.sso_remove()}
            </Button>
          </div>
        ) : null}
        {failed && !confirmingRemoval ? (
          <FieldError>{m.sso_action_error()}</FieldError>
        ) : null}
      </section>
    </>
  );
};
