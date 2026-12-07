import { Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import {
  MemberRoleSelection,
  MemberRolesFormEvent,
  MemberRolesFormPropsSchema,
  type MemberRolesFormMessages,
  type MemberRolesFormProps,
} from "./schema.js";

const defaultMessages = {
  en: { roles: "Roles", submit: "Save roles" },
  fr: { roles: "Rôles", submit: "Enregistrer les rôles" },
} as const;

export const memberRolesFormMessages = (locale?: string, overrides?: MemberRolesFormMessages) => {
  const defaults =
    defaultMessages[locale?.trim().toLowerCase().split("-")[0] === "fr" ? "fr" : "en"];
  return {
    roles: overrides?.roles ?? defaults.roles,
    submit: overrides?.submit ?? defaults.submit,
  };
};

export const canSubmitMemberRoles = (props: MemberRolesFormProps) =>
  !props.pending && !props.submitDisabled;

const Model = Schema.Struct({
  roles: MemberRoleSelection,
  open: Schema.Boolean,
}).annotate({ identifier: "MemberRolesFormModel" });

export const MemberRolesFormMessage = UiSchema.TaggedEnum({
  OpenChanged: { open: Schema.Boolean },
  Changed: { roles: MemberRoleSelection },
  Submitted: {},
}).annotate({ identifier: "MemberRolesFormMessage" });

export const memberRolesFormOptions = {
  name: "MemberRolesForm",
  props: MemberRolesFormPropsSchema,
  model: Model,
  message: MemberRolesFormMessage,
  events: MemberRolesFormEvent,
  restore: false,
} as const;

type Model = typeof Model.Type;
type Message = typeof MemberRolesFormMessage.Type;
type Event = typeof MemberRolesFormEvent.Type;
type Behaviours = {
  init: (context: { props: MemberRolesFormProps }) => Model;
  update: (
    context: Component.Update<Model, Message, Event, MemberRolesFormProps>,
    message: Message,
  ) => Model | Component.Step<Model, Message, Event>;
};

export const selectedMemberRoles = (props: MemberRolesFormProps, model: Model) =>
  props.value ?? model.roles;

export const memberRolesFormBehaviours: Behaviours = {
  init: ({ props }) => ({ roles: props.defaultValue ?? [], open: false }),
  update: Component.define(memberRolesFormOptions).update({
    OpenChanged: ($, { open }) => $.evolve({ open: open && !$.props.pending }),
    Changed: ($, { roles }) =>
      $.props.pending
        ? $.model
        : $.set($.props.value === undefined ? { ...$.model, roles } : $.model).emit(
            MemberRolesFormEvent.Changed({ roles }),
          ),
    Submitted: ($) =>
      canSubmitMemberRoles($.props)
        ? $.evolve({ open: false }).emit(
            MemberRolesFormEvent.Submit({ roles: selectedMemberRoles($.props, $.model) }),
          )
        : $.model,
  }),
};
