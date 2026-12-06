import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { Component } from "effect/ui";
import { AsyncResult } from "effect/reactivity";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "../auth-provider/react.js";
import { organizationScope } from "../organization-scope.js";
import {
  InvitationMessage,
  SendOrganizationInvitation,
  invitationCopy,
  invitationSubmission,
  organizationMemberInviteFormBehaviours,
  organizationMemberInviteFormOptions,
} from "./index.js";
import type {
  OrganizationMemberInviteFormProps,
  ScopedInviteProps,
} from "./schema.js";

export type { OrganizationMemberInviteFormProps } from "./schema.js";

const InviteModel = React.component(organizationMemberInviteFormOptions)
  .make(organizationMemberInviteFormBehaviours)
  .pipe(Component.provide(SendOrganizationInvitation.live));

type Callbacks = { onSent?: () => void };

export const OrganizationMemberInviteForm = (
  props: OrganizationMemberInviteFormProps & Callbacks = {},
) => {
  const auth = useAuth();
  const locale = useKrakstackLocale(props.locale ?? auth?.locale);
  const session = auth
    ? AsyncResult.getOrElse(auth.sessionResult, () => null)
    : null;
  const { baseUrl, organizationId, source } = organizationScope(props, {
    baseUrl: auth?.baseUrl,
    session,
  });
  return organizationId ? (
    <InviteForm
      key={JSON.stringify([baseUrl, organizationId, source?.session?.user.id])}
      {...props}
      baseUrl={baseUrl}
      organizationId={organizationId}
      locale={locale}
    />
  ) : null;
};

const InviteForm = ({ onSent, ...props }: ScopedInviteProps & Callbacks) => {
  const m = invitationCopy(props);
  const id = useId();
  const { model, send } = React.useView(InviteModel, props, {
    onEmit: () => onSent?.(),
  });
  const pending = model.status === "pending";
  const invalid = model.status === "invalid";
  return (
    <div>
      <form
        key={model.version}
        className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-start"
        noValidate
        aria-busy={pending}
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          send(
            invitationSubmission(
              new FormData(event.currentTarget).get("email"),
            ),
          );
        }}
      >
        <Field data-invalid={invalid}>
          <FieldLabel htmlFor={`${id}-email`}>
            {m.organization_member_email}
          </FieldLabel>
          <Input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            onChange={() => send(InvitationMessage.EmailEdited())}
            required
            disabled={pending}
            aria-invalid={invalid}
            aria-describedby={invalid ? `${id}-email-error` : undefined}
          />
          {invalid && (
            <FieldError id={`${id}-email-error`}>{m.invalidEmail}</FieldError>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-role`}>
            {m.organization_member_role}
          </FieldLabel>
          <Select
            items={m.roles}
            value={model.role}
            disabled={pending}
            onValueChange={(role) => {
              if (role !== null) send(InvitationMessage.RoleChanged({ role }));
            }}
          >
            <SelectTrigger id={`${id}-role`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {m.roles.map(({ label, value }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Button type="submit" disabled={pending} className="sm:mt-6">
          {m.organization_invite_member_title}
        </Button>
      </form>
      {model.status === "failed" && (
        <FieldError>{m.organization_invite_error}</FieldError>
      )}
      {model.status === "sent" && <p role="status">{m.sent}</p>}
    </div>
  );
};
