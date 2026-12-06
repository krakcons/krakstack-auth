import { Button } from "@/components/effectcn/button";
import { FieldError, FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import {
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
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
import { Field, Select } from "effect/ui/kit";
import { AuthProviderState } from "../auth-provider/index.js";
import { organizationScope } from "../organization-scope.js";
import {
  InvitationEvent,
  InvitationMessage,
  SendOrganizationInvitation,
  invitationCopy,
  invitationSubmission,
  organizationMemberInviteFormBehaviours,
  organizationMemberInviteFormOptions,
} from "./index.js";
import {
  InvitationRole,
  OrganizationMemberInviteFormPropsSchema,
} from "./schema.js";

export type { OrganizationMemberInviteFormProps } from "./schema.js";

const InviteForm = Html.component(organizationMemberInviteFormOptions)
  .make({
    ...organizationMemberInviteFormBehaviours,
    view: (h, model) => {
      const m = invitationCopy(h.props);
      const pending = model.status === "pending";
      const invalid = model.status === "invalid";
      return h.div.children(
        h.form
          .key(String(model.version))
          .class(
            "grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-start",
          )
          .attrs({ novalidate: "", "aria-busy": pending ? "true" : "false" })
          .on("submit", ({ fields }) => invitationSubmission(fields.email))
          .children(
            Field(h, {
              key: "email",
              props: { disabled: pending, invalid },
              view: (field) =>
                FieldRoot(h, field).children(
                  FieldLabel(h, field).children(m.organization_member_email),
                  field.control(
                    h.input
                      .class(inputVariants())
                      .on("input", () => InvitationMessage.EmailEdited())
                      .attrs({
                        name: "email",
                        type: "email",
                        autocomplete: "email",
                        required: "",
                      }),
                  ),
                  invalid && FieldError(h, field)?.children(m.invalidEmail),
                ),
            }),
            Select(h, {
              key: "role",
              props: {
                disabled: pending,
                open: model.roleOpen,
                value: model.role,
                items: m.roles,
                alignItemWithTrigger: false,
                sideOffset: 4,
              },
              onEmit: {
                RequestedOpen: () =>
                  InvitationMessage.RoleOpenChanged({ open: true }),
                RequestedClose: () =>
                  InvitationMessage.RoleOpenChanged({ open: false }),
                Picked: ({ value }) =>
                  Schema.is(InvitationRole)(value)
                    ? InvitationMessage.RoleChanged({ role: value })
                    : undefined,
                Settled: () => undefined,
              },
              view: (select) =>
                h.div
                  .class("min-w-0")
                  .children(
                    SelectLabel(h, select).children(m.organization_member_role),
                    SelectTrigger(h, select, {
                      class: "w-full min-w-0",
                    }).children(SelectValue(h, select), SelectIcon(h, select)),
                    SelectPositioner(h, select).children(
                      SelectPopup(h, select).children(
                        m.roles.map(({ label, value }) =>
                          SelectItem(h, select, { value }).children(
                            SelectItemText(h, select).children(label),
                            SelectItemIndicator(h, select, { value }),
                          ),
                        ),
                      ),
                    ),
                  ),
            }),
            Button(h, {
              props: { type: "submit", disabled: pending },
              loading: pending,
            })
              .class("sm:mt-6")
              .children(m.organization_invite_member_title),
          ),
        model.status === "failed" &&
          h.p
            .attr("role", "alert")
            .class("text-destructive text-sm")
            .children(m.organization_invite_error),
        model.status === "sent" && h.p.attr("role", "status").children(m.sent),
      );
    },
  })
  .pipe(Component.provide(SendOrganizationInvitation.live));

export const OrganizationMemberInviteForm = Html.component({
  name: "ScopedOrganizationMemberInviteForm",
  props: OrganizationMemberInviteFormPropsSchema,
  model: Schema.Null,
  message: InvitationEvent,
  events: InvitationEvent,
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
      ? InviteForm(h, {
          key: JSON.stringify([
            baseUrl,
            organizationId,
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
