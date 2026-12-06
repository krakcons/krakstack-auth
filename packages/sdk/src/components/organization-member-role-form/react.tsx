import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { Component } from "effect/ui";
import { AsyncResult } from "effect/reactivity";
import { ArrowLeft } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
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
  RoleEditorMessage,
  SaveOrganizationMemberRoles,
  organizationMemberRoleFormBehaviours,
  organizationMemberRoleFormOptions,
  roleEditorCopy,
  roleEditorDirty,
} from "./index.js";
import type {
  OrganizationMemberRoleFormProps,
  ScopedRoleProps,
} from "./schema.js";

export type { OrganizationMemberRoleFormProps } from "./schema.js";

const RoleEditorModel = React.component(organizationMemberRoleFormOptions)
  .make(organizationMemberRoleFormBehaviours)
  .pipe(Component.provide(SaveOrganizationMemberRoles.live));

type Callbacks = {
  onBack?: () => void;
  onSaved?: () => void;
};

const RoleEditor = ({
  onBack,
  onSaved,
  ...props
}: ScopedRoleProps & Callbacks) => {
  const m = roleEditorCopy(props);
  const id = useId();
  const { model, send } = React.useView(RoleEditorModel, props, {
    onEmit: ({ _tag }) => {
      if (_tag === "BackRequested") onBack?.();
      if (_tag === "Saved") onSaved?.();
    },
  });
  const pending = model.status === "pending";
  const invalid = model.status === "invalid";
  return (
    <form
      className="grid gap-4"
      noValidate
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        send(RoleEditorMessage.Submitted({}));
      }}
    >
      <Field data-invalid={invalid}>
        <FieldLabel htmlFor={id}>{m.organization_member_role}</FieldLabel>
        <Select
          multiple
          items={m.roles}
          value={[...model.roles]}
          disabled={pending}
          onValueChange={(roles) => send(RoleEditorMessage.Changed({ roles }))}
        >
          <SelectTrigger
            id={id}
            aria-invalid={invalid}
            aria-describedby={invalid ? `${id}-error` : undefined}
          >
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
        {invalid && (
          <FieldError id={`${id}-error`}>
            {m.organization_member_role_error}
          </FieldError>
        )}
      </Field>
      {model.status === "failed" && (
        <FieldError>
          {model.error ?? m.organization_member_role_error}
        </FieldError>
      )}
      <div className="flex justify-end gap-2">
        {props.showBack && (
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={() => send(RoleEditorMessage.BackRequested())}
          >
            <ArrowLeft />
            {m.organization_back}
          </Button>
        )}
        <Button type="submit" disabled={pending || !roleEditorDirty(model)}>
          {m.organization_member_role_save}
        </Button>
      </div>
    </form>
  );
};

export const OrganizationMemberRoleForm = (
  props: OrganizationMemberRoleFormProps & Callbacks,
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
    <RoleEditor
      key={JSON.stringify([
        baseUrl,
        organizationId,
        props.memberId,
        source?.session?.user.id,
      ])}
      {...props}
      baseUrl={baseUrl}
      organizationId={organizationId}
      locale={locale}
    />
  ) : null;
};
