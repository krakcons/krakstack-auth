import { Effect, Option, Redacted, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { organizationRoles } from "../../roles.js";
import { EmailAddress } from "../../schema.js";
import { authHttpClient } from "../auth-client-api.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import { ListSentOrganizationInvitations } from "../organization-switcher/queries.js";
import { defaultMessages as switcherMessages } from "../organization-switcher/messages.js";
import {
  InvitationEmail,
  InvitationRole,
  InviteEmailDraft,
  ScopedInviteProps,
  type OrganizationMemberInviteFormProps,
} from "./schema.js";

const defaultMessages = {
  en: {
    ...switcherMessages.en,
    organization_invite_submit: "Invite",
    invalidEmail: "Enter a valid email address.",
    sent: "Invitation sent.",
  },
  fr: {
    ...switcherMessages.fr,
    organization_invite_submit: "Inviter",
    invalidEmail: "Saisissez une adresse courriel valide.",
    sent: "Invitation envoyée.",
  },
};

export const invitationCopy = (
  { locale, messages }: OrganizationMemberInviteFormProps,
  fallback?: string,
) => {
  const language =
    (locale ?? fallback)?.trim().toLowerCase().split("-")[0] === "fr"
      ? "fr"
      : "en";
  const labels = {
    ...defaultMessages[language],
    ...messages,
  };
  return {
    ...labels,
    roles: organizationRoles.map((value) => ({
      value,
      label: labels[`organization_role_${value}`],
    })),
  };
};

const Status = Schema.Literals([
  "idle",
  "invalid",
  "pending",
  "failed",
  "sent",
]);
const Model = Schema.Struct({
  role: InvitationRole,
  status: Status,
  roleOpen: Schema.Boolean,
  version: Schema.Number,
}).annotate({ identifier: "OrganizationMemberInviteModel" });

export const InvitationMessage = UiSchema.TaggedEnum({
  EmailEdited: {},
  RoleOpenChanged: { open: Schema.Boolean },
  RoleChanged: { role: InvitationRole },
  Submitted: { email: InviteEmailDraft },
  Completed: { sent: Schema.Boolean },
}).annotate({ identifier: "OrganizationMemberInviteFormMessage" });

export const invitationSubmission = (email: unknown) =>
  InvitationMessage.Submitted({
    email: Redacted.make(Schema.is(Schema.String)(email) ? email : ""),
  });

export const InvitationEvent = UiSchema.TaggedEnum({
  Submit: {},
}).annotate({ identifier: "OrganizationMemberInviteFormEvent" });

export class SendOrganizationInvitation extends Command.Service<SendOrganizationInvitation>()(
  "auth/SendOrganizationInvitation",
  {
    args: {
      baseUrl: ScopedInviteProps.fields.baseUrl,
      organizationId: ScopedInviteProps.fields.organizationId,
      email: Schema.Redacted(EmailAddress, { disallowJsonEncode: true }),
      role: InvitationRole,
    },
    success: InvitationMessage,
  },
) {
  static live = this.toLayer(({ baseUrl, organizationId, email, role }) =>
    Effect.gen(function* () {
      const { auth } = yield* authHttpClient(baseUrl);
      yield* auth.organizationInviteMember({
        payload: {
          organizationId,
          email: Redacted.value(email),
          role: role === "support" ? "member" : role,
        },
      });
      yield* ListSentOrganizationInvitations.invalidate({
        baseUrl,
        organizationId,
      });
      yield* Effect.sync(notifyAuthChange);
      return InvitationMessage.Completed({ sent: true });
    }).pipe(
      Effect.catch(() =>
        Effect.succeed(InvitationMessage.Completed({ sent: false })),
      ),
    ),
  );
}

export const organizationMemberInviteFormOptions = {
  name: "OrganizationMemberInviteForm",
  props: ScopedInviteProps,
  model: Model,
  message: InvitationMessage,
  events: InvitationEvent,
  restore: false,
} as const;

type Model = typeof Model.Type;
type Message = typeof InvitationMessage.Type;
type Event = typeof InvitationEvent.Type;

export const organizationMemberInviteFormBehaviours: {
  init: () => Model;
  update: (
    context: Component.Update<Model, Message, Event, ScopedInviteProps>,
    message: Message,
  ) =>
    Model | Component.Step<Model, Message, Event, SendOrganizationInvitation>;
} = {
  init: (): typeof Model.Type => ({
    role: "member",
    roleOpen: false,
    status: "idle",
    version: 0,
  }),
  update: Component.define(organizationMemberInviteFormOptions).update({
    EmailEdited: ($) =>
      $.model.status === "pending" || $.model.status === "idle"
        ? $.model
        : $.evolve({ status: "idle" }),
    RoleOpenChanged: ($, { open }) =>
      $.evolve({ roleOpen: open && $.model.status !== "pending" }),
    RoleChanged: ($, { role }) =>
      $.model.status === "pending"
        ? $.model
        : $.evolve({ role, roleOpen: false }),
    Submitted: ($, { email }) => {
      if ($.model.status === "pending") return $.model;
      const decoded = Schema.decodeOption(InvitationEmail)(
        Redacted.value(email),
      );
      return Option.isNone(decoded)
        ? $.evolve({ status: "invalid" })
        : $.evolve({ status: "pending", roleOpen: false }).run(
            SendOrganizationInvitation.make({
              organizationId: $.props.organizationId,
              baseUrl: $.props.baseUrl,
              email: Redacted.make(decoded.value),
              role: $.model.role,
            }),
          );
    },
    Completed: ($, { sent }) =>
      sent
        ? $.evolve({
            role: "member",
            status: "sent",
            version: $.model.version + 1,
          }).emit(InvitationEvent.Submit())
        : $.evolve({ status: "failed" }),
  }),
};
