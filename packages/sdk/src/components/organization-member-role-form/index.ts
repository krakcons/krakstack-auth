import { Effect, Option, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { normalizeOrganizationRoles, organizationRoles } from "../../roles.js";
import { authHttpClient } from "../auth-client-api.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import {
  GetActiveAuthOrganization,
  GetAuthInvitations,
  GetAuthOrganizations,
  GetAuthSession,
} from "../auth-provider/index.js";
import { organizationSwitcherMessages } from "../organization-switcher/messages.js";
import { ListOrganizationMembers } from "../organization-switcher/queries.js";
import {
  MemberRoleFailure,
  ScopedRoleProps,
  OrganizationMemberRoleSelection,
  OrganizationMemberRoles,
  type OrganizationMemberRoleFormProps,
} from "./schema.js";

export const roleEditorCopy = (
  props: OrganizationMemberRoleFormProps,
  fallback?: string,
) => {
  const language = (props.locale ?? fallback)
    ?.trim()
    .toLowerCase()
    .split("-")[0];
  const locale = language === "fr" ? "fr" : "en";
  const labels = organizationSwitcherMessages(props.messages, locale);
  return {
    ...labels,
    roles: organizationRoles.map((value) => ({
      value,
      label: labels[`organization_role_${value}`],
    })),
  };
};

const Model = Schema.Struct({
  initialRoles: OrganizationMemberRoleSelection,
  roles: OrganizationMemberRoleSelection,
  rolesOpen: Schema.Boolean,
  status: Schema.Literals(["idle", "invalid", "pending", "failed"]),
  error: Schema.optionalKey(Schema.String),
}).annotate({ identifier: "OrganizationMemberRoleEditorModel" });

export const RoleEditorMessage = UiSchema.TaggedEnum({
  RolesOpenChanged: { open: Schema.Boolean },
  Changed: { roles: OrganizationMemberRoleSelection },
  Submitted: { baseUrl: Schema.optional(Schema.String) },
  Saved: {},
  Failed: { error: Schema.optionalKey(Schema.String) },
  BackRequested: {},
}).annotate({ identifier: "OrganizationMemberRoleFormMessage" });

export const RoleEditorEvent = UiSchema.TaggedEnum({
  Saved: {},
  BackRequested: {},
}).annotate({ identifier: "OrganizationMemberRoleFormEvent" });

export class SaveOrganizationMemberRoles extends Command.Service<SaveOrganizationMemberRoles>()(
  "auth/SaveOrganizationMemberRoles",
  {
    args: {
      baseUrl: ScopedRoleProps.fields.baseUrl,
      organizationId: ScopedRoleProps.fields.organizationId,
      memberId: ScopedRoleProps.fields.memberId,
      roles: OrganizationMemberRoles,
    },
    success: RoleEditorMessage,
  },
) {
  static live = this.toLayer(({ baseUrl, organizationId, memberId, roles }) =>
    Effect.gen(function* () {
      const { auth } = yield* authHttpClient(baseUrl);
      yield* auth.organizationUpdateMemberRole({
        payload: { organizationId, memberId, role: roles },
      });
      yield* Effect.all(
        [
          GetAuthSession.invalidate({ baseUrl }),
          GetAuthOrganizations.invalidate({ baseUrl }),
          GetActiveAuthOrganization.invalidate(),
          GetAuthInvitations.invalidate({ baseUrl }),
          ListOrganizationMembers.invalidate({ baseUrl, organizationId }),
        ],
        { discard: true },
      );
      yield* Effect.sync(notifyAuthChange);
      return RoleEditorMessage.Saved();
    }).pipe(
      Effect.catch((error) =>
        Effect.succeed(
          RoleEditorMessage.Failed(
            Schema.is(MemberRoleFailure)(error) && error.message
              ? { error: error.message }
              : {},
          ),
        ),
      ),
    ),
  );
}

export const organizationMemberRoleFormOptions = {
  name: "OrganizationMemberRoleForm",
  props: ScopedRoleProps,
  model: Model,
  message: RoleEditorMessage,
  events: RoleEditorEvent,
  restore: false,
} as const;

type Model = typeof Model.Type;
type Message = typeof RoleEditorMessage.Type;
type Event = typeof RoleEditorEvent.Type;

export const roleEditorDirty = ({ roles, initialRoles }: Model) =>
  roles.length !== initialRoles.length ||
  roles.some((role) => !initialRoles.includes(role));

type Behaviours = {
  init: (context: { props: ScopedRoleProps }) => Model;
  update: (
    context: Component.Update<Model, Message, Event, ScopedRoleProps>,
    message: Message,
  ) =>
    Model | Component.Step<Model, Message, Event, SaveOrganizationMemberRoles>;
};

export const organizationMemberRoleFormBehaviours: Behaviours = {
  init: ({ props }) => {
    const roles = normalizeOrganizationRoles(props.role);
    return { initialRoles: roles, roles, rolesOpen: false, status: "idle" };
  },
  update: Component.define(organizationMemberRoleFormOptions).update({
    RolesOpenChanged: ($, { open }) =>
      $.evolve({ rolesOpen: open && $.model.status !== "pending" }),
    Changed: ($, { roles }) =>
      $.model.status === "pending"
        ? $.model
        : $.evolve({ roles, status: "idle", error: undefined }),
    Submitted: ($, { baseUrl }) => {
      if ($.model.status === "pending" || !roleEditorDirty($.model))
        return $.model;
      const decoded = Schema.decodeOption(OrganizationMemberRoles)(
        $.model.roles,
      );
      return Option.isNone(decoded)
        ? $.evolve({ status: "invalid", rolesOpen: false })
        : $.evolve({
            status: "pending",
            rolesOpen: false,
            error: undefined,
          }).run(
            SaveOrganizationMemberRoles.make({
              baseUrl: $.props.baseUrl ?? baseUrl,
              organizationId: $.props.organizationId,
              memberId: $.props.memberId,
              roles: decoded.value,
            }),
          );
    },
    Saved: ($) =>
      $.evolve({ initialRoles: $.model.roles, status: "idle" }).emit(
        RoleEditorEvent.Saved(),
      ),
    Failed: ($, { error }) => $.evolve({ status: "failed", error }),
    BackRequested: ($) =>
      $.model.status === "pending"
        ? $.model
        : $.evolve({
            roles: $.model.initialRoles,
            rolesOpen: false,
            status: "idle",
            error: undefined,
          }).emit(RoleEditorEvent.BackRequested()),
  }),
};
