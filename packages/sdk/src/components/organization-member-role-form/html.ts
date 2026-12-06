import { Button } from "@/components/effectcn/button";
import {
  SelectIcon,
  SelectItem,
  SelectItemCheckbox,
  SelectItemText,
  SelectLabel,
  SelectPopup,
  SelectPositioner,
  SelectTrigger,
  SelectValue,
} from "@/components/effectcn/select";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Select } from "effect/ui/kit";
import {
  OrganizationMemberRoleFormPropsSchema,
  OrganizationMemberRoleSelection,
} from "./schema.js";
import { AuthProviderState } from "../auth-provider/index.js";
import { organizationScope } from "../organization-scope.js";
import {
  RoleEditorEvent,
  RoleEditorMessage,
  SaveOrganizationMemberRoles,
  organizationMemberRoleFormBehaviours,
  organizationMemberRoleFormOptions,
  roleEditorCopy,
  roleEditorDirty,
} from "./index.js";

export type { OrganizationMemberRoleFormProps } from "./schema.js";

const RoleForm = Html.component(organizationMemberRoleFormOptions)
  .make({
    ...organizationMemberRoleFormBehaviours,
    view: (h, model) => {
      const m = roleEditorCopy(h.props);
      const pending = model.status === "pending";
      const invalid = model.status === "invalid";
      const errorId = h.id("roles-error");
      return h.form
        .class("grid gap-4")
        .attrs({ novalidate: "", "aria-busy": pending ? "true" : "false" })
        .on("submit", () => RoleEditorMessage.Submitted({}))
        .children(
          Select(h, {
            props: {
              multiple: true,
              disabled: pending,
              open: model.rolesOpen,
              value: model.roles,
              items: m.roles,
              alignItemWithTrigger: false,
              sideOffset: 4,
            },
            onEmit: {
              RequestedOpen: () =>
                RoleEditorMessage.RolesOpenChanged({ open: true }),
              RequestedClose: () =>
                RoleEditorMessage.RolesOpenChanged({ open: false }),
              Picked: ({ value }) =>
                Schema.is(OrganizationMemberRoleSelection)(value)
                  ? RoleEditorMessage.Changed({ roles: value })
                  : undefined,
              Settled: () => undefined,
            },
            view: (select) =>
              h.div.children(
                SelectLabel(h, select).children(m.organization_member_role),
                SelectTrigger(h, select, { class: "w-full min-w-0" })
                  .attrs({
                    "aria-invalid": invalid ? "true" : undefined,
                    "aria-describedby": invalid ? errorId : undefined,
                  })
                  .children(SelectValue(h, select), SelectIcon(h, select)),
                SelectPositioner(h, select).children(
                  SelectPopup(h, select).children(
                    m.roles.map(({ value, label }) =>
                      SelectItem(h, select, { value }).children(
                        SelectItemCheckbox(h),
                        SelectItemText(h, select).children(label),
                      ),
                    ),
                  ),
                ),
              ),
          }),
          (invalid || model.status === "failed") &&
            h.p
              .attrs({ id: errorId, role: "alert" })
              .class("text-destructive text-sm")
              .children(model.error ?? m.organization_member_role_error),
          h.div.class("flex justify-end gap-2").children(
            h.props.showBack &&
              Button(h, {
                props: { type: "button", disabled: pending },
                variant: "outline",
                onPress: RoleEditorMessage.BackRequested(),
              }).children(m.organization_back),
            Button(h, {
              props: {
                type: "submit",
                disabled: pending || !roleEditorDirty(model),
              },
              loading: pending,
            }).children(m.organization_member_role_save),
          ),
        );
    },
  })
  .pipe(Component.provide(SaveOrganizationMemberRoles.live));

export const OrganizationMemberRoleForm = Html.component({
  name: "ScopedOrganizationMemberRoleForm",
  props: OrganizationMemberRoleFormPropsSchema,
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
      ? AsyncResult.getOrElse(
          AsyncResult.map(auth.session, Redacted.value),
          () => null,
        )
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
