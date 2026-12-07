import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { AuthProviderState } from "../auth-provider/index.js";
import { MemberRolesForm } from "../member-roles-form/html.js";
import { organizationScope } from "../organization-scope.js";
import {
  RoleEditorEvent,
  RoleEditorMessage,
  SaveOrganizationMemberRoles,
  organizationMemberFormBehaviours,
  organizationMemberFormOptions,
  roleEditorCopy,
  roleEditorDirty,
  roleEditorSelectionChanged,
} from "./index.js";
import { OrganizationMemberRolesFormPropsSchema } from "./schema.js";

export type { OrganizationMemberRolesFormProps } from "./schema.js";

const RoleForm = Html.component(organizationMemberFormOptions)
  .make({
    ...organizationMemberFormBehaviours,
    view: (h, model) =>
      MemberRolesForm(h, {
        props: {
          ...roleEditorCopy(h.props, model),
          value: model.roles,
          pending: model.status === "pending",
          submitDisabled: !roleEditorDirty(model),
        },
        onEmit: {
          Changed: ({ roles }) => roleEditorSelectionChanged(roles),
          Submit: () => RoleEditorMessage.Submitted({}),
        },
      }),
  })
  .pipe(Component.provide(SaveOrganizationMemberRoles.live));

export const OrganizationMemberRolesForm = Html.component({
  name: "ScopedOrganizationMemberRolesForm",
  props: OrganizationMemberRolesFormPropsSchema,
  model: Schema.Null,
  message: RoleEditorEvent,
  events: RoleEditorEvent,
  reads: {
    auth: { owner: AuthProviderState, optional: true },
    locale: krakstackLocaleRead,
  },
  restore: false,
}).make({
  init: () => null,
  update: ($, event) => $.emit(event),
  view: (h) => {
    const auth = h.reads.auth;
    const session = auth
      ? AsyncResult.getOrElse(AsyncResult.map(auth.session, Redacted.value), () => null)
      : null;
    const { baseUrl, organizationId, source } = organizationScope(h.props, {
      baseUrl: auth?.baseUrl,
      session,
    });
    return organizationId
      ? RoleForm(h, {
          key: JSON.stringify([
            baseUrl,
            organizationId,
            h.props.memberId,
            source?.session?.user.id,
          ]),
          props: {
            ...h.props,
            baseUrl,
            organizationId,
            locale: h.props.locale ?? h.reads.locale?.locale ?? auth?.locale,
          },
          onEmit: (event) => event,
        })
      : View.text("");
  },
});
