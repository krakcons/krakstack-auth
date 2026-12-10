import { Array, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { parseRoleList } from "../../roles.js";
import type {
  FullAuthOrganization,
  AuthInvitation,
} from "../../auth/schema.js";
import {
  OrganizationAction,
  OrganizationActionResult,
  RunOrganizationAction,
} from "./actions.js";
import {
  OrganizationSummarySchema,
  OrganizationSwitcherDialogSchema,
  OrganizationSwitcherPropsSchema,
  type OrganizationSwitcherProps,
} from "./schema.js";

const Dialog = Schema.NullOr(OrganizationSwitcherDialogSchema);
const Model = Schema.Struct({
  dialog: Dialog,
  menuOpen: Schema.Boolean,
  projectsExpanded: Schema.Boolean,
  deleting: Schema.Boolean,
  pending: Schema.Boolean,
  profilePending: Schema.optionalKey(Schema.Boolean),
  result: Schema.optional(OrganizationActionResult),
  invitationNow: Schema.optionalKey(Schema.Number),
  inviting: Schema.optionalKey(Schema.Boolean),
  editingMember: Schema.optional(
    Schema.Struct({
      organizationId: Schema.String,
      memberId: Schema.String,
    }).annotate({ identifier: "OrganizationMemberRoleEditorTarget" }),
  ),
}).annotate({
  identifier: "OrganizationSwitcherModel",
});
export const OrganizationSwitcherMessage = UiSchema.TaggedEnum({
  DialogRequested: { dialog: Dialog },
  ProfilePendingChanged: { pending: Schema.Boolean },
  DataChanged: {},
  MenuRequested: { open: Schema.Boolean },
  ProjectsToggled: {},
  DeletionRequested: { open: Schema.Boolean },
  InvitationClockAdvanced: { now: Schema.Number },
  InviteFormRequested: { open: Schema.Boolean },
  MemberRoleEditorRequested: {
    organizationId: Schema.String,
    memberId: Schema.optional(Schema.String),
  },
  OrganizationCreated: { organization: OrganizationSummarySchema },
  ActionRequested: {
    baseUrl: Schema.optional(Schema.String),
    action: OrganizationAction,
  },
  ActionFinished: { result: OrganizationActionResult },
}).annotate({ identifier: "OrganizationSwitcherMessage" });
export const OrganizationSwitcherEvent = UiSchema.TaggedEnum({
  DialogChanged: { dialog: Dialog },
  Changed: { organization: Schema.NullOr(OrganizationSummarySchema) },
  Created: { organization: OrganizationSummarySchema },
}).annotate({ identifier: "OrganizationSwitcherEvent" });

export const organizationSwitcherOptions = {
  name: "OrganizationSwitcher",
  props: OrganizationSwitcherPropsSchema,
  model: Model,
  message: OrganizationSwitcherMessage,
  events: OrganizationSwitcherEvent,
  restore: false,
} as const;

export const currentDialog = (
  props: OrganizationSwitcherProps,
  model: Model,
) => (props.dialog === undefined ? model.dialog : props.dialog);

type Model = typeof Model.Type;
type Msg = typeof OrganizationSwitcherMessage.Type;
type Event = typeof OrganizationSwitcherEvent.Type;
const update: (
  context: Component.Update<Model, Msg, Event, OrganizationSwitcherProps>,
  message: Msg,
) => Model | Component.Step<Model, Msg, Event, RunOrganizationAction> =
  Component.define(organizationSwitcherOptions).update({
    DataChanged: ($) => $.model,
    ProfilePendingChanged: ($, { pending }) => $.evolve({ profilePending: pending }),
    InvitationClockAdvanced: ($, { now }) => $.evolve({ invitationNow: now }),
    InviteFormRequested: ($, { open }) =>
      $.model.pending
        ? $.model
        : $.evolve({ inviting: open, result: undefined }),
    MenuRequested: ($, { open }) =>
      $.evolve({ menuOpen: open, projectsExpanded: false }),
    ProjectsToggled: ($) =>
      $.evolve({ projectsExpanded: !$.model.projectsExpanded }),
    DialogRequested: ($, { dialog }) => {
      if ($.model.profilePending && dialog === null &&
        (currentDialog($.props, $.model) === "create" || currentDialog($.props, $.model) === "manage")) return $.model;
      if (currentDialog($.props, $.model) === dialog) return $.model;
      const step = $.evolve({
        profilePending: false,
        result: undefined,
        editingMember: undefined,
        inviting: false,
      });
      return (
        $.props.dialog === undefined ? step.evolve({ dialog }) : step
      ).emit(OrganizationSwitcherEvent.DialogChanged({ dialog }));
    },
    DeletionRequested: ($, { open }) =>
      $.model.pending
        ? $.model
        : $.evolve({
            deleting: open,
            result: undefined,
          }),
    MemberRoleEditorRequested: ($, { organizationId, memberId }) =>
      $.model.pending
        ? $.model
        : $.evolve({
            editingMember:
              memberId === undefined ? undefined : { organizationId, memberId },
            result: undefined,
          }),
    OrganizationCreated: ($, { organization }) => {
      const step = $.evolve($.props.dialog === undefined ? { dialog: null } : {});
      return step
        .emit(OrganizationSwitcherEvent.DialogChanged({ dialog: null }))
        .emit(OrganizationSwitcherEvent.Created({ organization }))
        .emit(OrganizationSwitcherEvent.Changed({ organization }));
    },
    ActionRequested: ($, args) =>
      $.model.pending
        ? $.model
        : $.evolve({
            pending: true,
            result: undefined,
          }).run(
            RunOrganizationAction.make(args).pipe(
              Command.map((result) =>
                OrganizationSwitcherMessage.ActionFinished({ result }),
              ),
            ),
          ),
    ActionFinished: ($, { result }) => {
      const close =
        !result.issue && ["Leave", "Delete"].includes(result.kind);
      let step = $.evolve({
        pending: false,
        result,
      });
      if (close) {
        step = step.evolve({ deleting: false });
        if ($.props.dialog === undefined) step = step.evolve({ dialog: null });
        if (currentDialog($.props, $.model) !== null)
          step = step.emit(
            OrganizationSwitcherEvent.DialogChanged({ dialog: null }),
          );
      }
      if (!result.issue) {
        if (result.organization) {
          step = step.emit(
            OrganizationSwitcherEvent.Changed({
              organization: result.organization,
            }),
          );
        } else if (result.kind === "Leave" || result.kind === "Delete") {
          step = step.emit(
            OrganizationSwitcherEvent.Changed({ organization: null }),
          );
        }
      }
      return step;
    },
  });

export const organizationSwitcherBehaviours = {
  init: ({ props }: { props: OrganizationSwitcherProps }): Model => ({
    dialog: props.defaultDialog ?? null,
    menuOpen: false,
    projectsExpanded: false,
    deleting: false,
    pending: false,
  }),
  update,
};

export const organizationCapabilities = (
  active: FullAuthOrganization | null,
  userId: string | undefined,
  impersonated: boolean,
  features?: OrganizationSwitcherProps["features"],
) => {
  const roles = parseRoleList(
    active?.members.find((member) => member.userId === userId)?.role,
  );
  const canUpdate = roles.includes("owner") || roles.includes("admin");
  return {
    canUpdate,
    canManageApiKeys: roles.includes("owner"),
    canManageSecurity: canUpdate && !impersonated,
    canSwitch: features?.organizationSwitching ?? true,
    canCreate: features?.organizationCreation ?? true,
    canViewInvitations: features?.userInvitations ?? true,
  };
};

export const visibleOrganizations = <T extends { id: string }>(
  organizations: readonly T[],
  allowedIds?: readonly string[],
) =>
  Array.dedupeWith(
    organizations.filter(({ id }) => !allowedIds || allowedIds.includes(id)),
    (left, right) => left.id === right.id,
  );

export const pendingInvitations = (invitations: readonly AuthInvitation[]) =>
  invitations.filter(({ status }) => status === "pending");
