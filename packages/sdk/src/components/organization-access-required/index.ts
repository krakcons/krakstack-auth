import { Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import {
  interpolate,
  resolveMemberRequiredMessages,
} from "../member-required/messages.js";
import {
  OrganizationAccessRequiredPropsSchema,
  type OrganizationAccessRequiredSharedProps,
} from "./schema.js";

export const OrganizationAccessStatus = Schema.Literals([
  "idle",
  "pending",
  "failed",
]).annotate({ identifier: "OrganizationAccessStatus" });

export const organizationAccessViewProps = Schema.Struct({
  ...OrganizationAccessRequiredPropsSchema.fields,
  locale: Schema.optional(Schema.String),
  accountEmail: Schema.optional(Schema.String),
  loadSession: Schema.optional(Schema.Boolean),
  baseUrl: Schema.optional(Schema.String),
  switchStatus: Schema.optional(OrganizationAccessStatus),
}).annotate({ identifier: "OrganizationAccessViewProps" });

type ViewProps = typeof organizationAccessViewProps.Type;

export const organizationAccessCopy = (
  props: OrganizationAccessRequiredSharedProps,
  locale = "en",
) => {
  const labels = resolveMemberRequiredMessages(
    locale.toLowerCase().split("-")[0] === "fr" ? "fr" : "en",
    props.messages,
  );
  return {
    ...labels,
    description: `${interpolate(labels.member_required_org_description, { organization: props.organizationName })} ${labels.member_required_contact_description}`,
  };
};

export const organizationAccountSwitchTarget = (props: ViewProps) =>
  props.accountEmail && props.signInHref && props.switchStatus !== "pending"
    ? props.signInHref
    : undefined;

export const OrganizationAccessMessage = UiSchema.TaggedEnum({
  SwitchPressed: { hasAccount: Schema.Boolean },
  SessionChanged: {},
}).annotate({ identifier: "OrganizationAccessMessage" });

export const OrganizationAccessEvent = UiSchema.TaggedEnum({
  SwitchRequested: { signInHref: Schema.String },
}).annotate({ identifier: "OrganizationAccessEvent" });

export const organizationAccessRequiredOptions = {
  name: "OrganizationAccessRequired",
  props: organizationAccessViewProps,
  model: Schema.Null,
  message: OrganizationAccessMessage,
  events: OrganizationAccessEvent,
  restore: false,
} as const;

type Message = typeof OrganizationAccessMessage.Type;
type Event = typeof OrganizationAccessEvent.Type;
const update: (
  context: Component.Update<null, Message, Event, ViewProps>,
  message: Message,
) => null | Component.Step<null, Message, Event, never> = Component.define(
  organizationAccessRequiredOptions,
).update({
  SwitchPressed: ($, { hasAccount }) => {
    const signInHref =
      hasAccount && $.props.switchStatus !== "pending"
        ? $.props.signInHref
        : undefined;
    return signInHref
      ? $.emit(OrganizationAccessEvent.SwitchRequested({ signInHref }))
      : $.model;
  },
  SessionChanged: ($) => $.model,
});

export const organizationAccessRequiredBehaviours = {
  init: () => null,
  update,
};
