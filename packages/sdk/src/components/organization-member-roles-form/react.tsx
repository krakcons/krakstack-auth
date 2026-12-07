import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { useAuth } from "../auth-provider/react.js";
import { MemberRolesForm } from "../member-roles-form/react.js";
import { organizationScope } from "../organization-scope.js";
import {
  RoleEditorMessage,
  SaveOrganizationMemberRoles,
  organizationMemberFormBehaviours,
  organizationMemberFormOptions,
  roleEditorCopy,
  roleEditorDirty,
  roleEditorSelectionChanged,
} from "./index.js";
import type { OrganizationMemberRolesFormProps, ScopedRoleProps } from "./schema.js";

export type { OrganizationMemberRolesFormProps } from "./schema.js";

const RoleEditorModel = React.component(organizationMemberFormOptions)
  .make(organizationMemberFormBehaviours)
  .pipe(Component.provide(SaveOrganizationMemberRoles.live));

type Callbacks = {
  onSubmit?: (roles: readonly string[]) => void;
};

const RoleEditor = ({ onSubmit, ...props }: ScopedRoleProps & Callbacks) => {
  const { model, send } = React.useView(RoleEditorModel, props, {
    onEmit: ({ roles }) => onSubmit?.(roles),
  });
  return (
    <MemberRolesForm
      {...roleEditorCopy(props, model)}
      value={model.roles}
      pending={model.status === "pending"}
      submitDisabled={!roleEditorDirty(model)}
      onChange={(roles) => {
        const message = roleEditorSelectionChanged(roles);
        if (message) send(message);
      }}
      onSubmit={() => send(RoleEditorMessage.Submitted({}))}
    />
  );
};

export const OrganizationMemberRolesForm = (props: OrganizationMemberRolesFormProps & Callbacks) => {
  const auth = useAuth();
  const locale = useKrakstackLocale(props.locale ?? auth?.locale);
  const session = auth ? AsyncResult.getOrElse(auth.sessionResult, () => null) : null;
  const { baseUrl, organizationId, source } = organizationScope(props, {
    baseUrl: auth?.baseUrl,
    session,
  });
  return organizationId ? (
    <RoleEditor
      key={JSON.stringify([baseUrl, organizationId, props.memberId, source?.session?.user.id])}
      {...props}
      baseUrl={baseUrl}
      organizationId={organizationId}
      locale={locale}
    />
  ) : null;
};
