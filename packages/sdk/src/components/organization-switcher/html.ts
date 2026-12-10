import { Button } from "@/components/effectcn/button";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { AppBrand } from "@krak-stack/registry/app-brand/html";
import { AssociatedProjectsNotice } from "../associated-projects-notice/html.js";
import { associatedProjectsClasses as projectClasses } from "../associated-projects-notice/classes.js";
import {
  associatedProjectsNoticeData,
  associatedProjectsNoticeLayers,
} from "../associated-projects-notice/index.js";
import {
  DataTable as RegistryDataTable,
  type DataTableColumn,
} from "@krak-stack/registry/data-table/html";
import {
  Building2,
  ChevronsUpDown,
  Copy,
  KeyRound,
  Mail,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "@krak-stack/registry/lucide-effect";
import { Effect, Redacted, Schema, Stream } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, Subscription, UiSchema, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Dialog, Menu } from "effect/ui/kit";
import {
  DialogBackdrop,
  DialogCloseIcon,
  DialogDescription,
  DialogHeader,
  dialogHeaderDivider,
  DialogPopup,
  DialogTitle,
  DialogViewport,
} from "@/components/effectcn/dialog";
import {
  MenuItem,
  MenuPopup,
  MenuPositioner,
  MenuSeparator,
} from "@/components/effectcn/menu";
import {
  normalizeOrganizationRole,
  organizationRoles,
} from "../../roles.js";
import { cn } from "../utils.js";
import { organizationSwitcherClasses as classes } from "./classes.js";
import { scrollableDialogClasses } from "../scrollable-dialog-classes.js";
import { BackButton } from "../back-button/html.js";
import {
  AuthProviderState,
  GetActiveAuthOrganization,
  GetAuthInvitations,
  GetAuthOrganizations,
  GetAuthSession,
  type AuthProviderSharedState,
} from "../auth-provider/index.js";
import { deletionControlsEnabled } from "../deletion-visibility.js";
import { ApiKeyManagementPanelLive } from "../api-key-management/html.js";
import { canDeleteOrganization } from "../organization-deletion-request.js";
import {
  invitationDisplayStatus,
  isInvitationExpired,
  nextInvitationExpiration,
} from "../invitation-expiration.js";
import { OrganizationSecuritySettings } from "../organization-security-settings/html.js";
import { ssoCopy } from "../organization-security-settings/index.js";
import { OrganizationMemberInviteForm } from "../organization-member-invite-form/html.js";
import { OrganizationMemberRolesForm } from "../organization-member-roles-form/html.js";
import { OrganizationMembersTable } from "../organization-members-table/html.js";
import { OrganizationInvitationsTable } from "../organization-invitations-table/html.js";
import { OrganizationCreateForm } from "../organization-create-form/html.js";
import { OrganizationProfileForm } from "../organization-profile-form/html.js";
import { OrganizationAction, RunOrganizationAction } from "./actions.js";
import {
  organizationDisplay,
  organizationSwitcherSubtitle,
} from "./display.js";
import {
  currentDialog,
  organizationCapabilities,
  OrganizationSwitcherMessage as Message,
  organizationSwitcherBehaviours,
  organizationSwitcherOptions,
  pendingInvitations,
  visibleOrganizations,
} from "./index.js";
import {
  organizationMessageFns,
  organizationSwitcherMessages,
} from "./messages.js";
import {
  ListOrganizationMembers,
  ListOrganizationProjects,
} from "./queries.js";
import type {
  OrganizationSummary,
  OrganizationSwitcherDialog,
} from "./schema.js";
import {
} from "./schema.js";

export type {
  OrganizationSwitcherDialog,
  OrganizationSwitcherFeatures,
  OrganizationSwitcherProps,
} from "./schema.js";
export { OrganizationSwitcherEvent } from "./index.js";
export { RunOrganizationAction } from "./actions.js";

const contentClass = "grid gap-3";
const dataChanged = () => Message.DataChanged();
// The registry's HTML table provides its own commands.
type SelfContained<T> =
  T extends Component.Component<
    infer N,
    infer P,
    infer M,
    infer Msg,
    infer E,
    infer _R,
    infer H,
    infer Q,
    infer S
  >
    ? Component.Component<N, P, M, Msg, E, never, H, Q, S>
    : never;
const DataTable = RegistryDataTable as SelfContained<typeof RegistryDataTable>;

const activeOrganizationArgs = ({
  props,
  reads,
  queries,
}: {
  props: Parameters<typeof currentDialog>[0];
  reads: { auth?: AuthProviderSharedState };
  queries: {
    active: AsyncResult.AsyncResult<
      import("../../auth/schema.js").FullAuthOrganization | null,
      unknown
    >;
  };
}) => {
  const baseUrl = props.baseUrl ?? reads.auth?.baseUrl;
  const provider = reads.auth?.baseUrl === baseUrl ? reads.auth : undefined;
  const active = AsyncResult.getOrElse(
    provider?.loadActiveOrganization && !provider.organizationId
      ? provider.activeOrganization
      : queries.active,
    () => null,
  );
  return active ? { baseUrl, organizationId: active.id } : undefined;
};

const ClockEvent = UiSchema.TaggedEnum({
  Elapsed: { now: Schema.Number },
}).annotate({ identifier: "OrganizationInvitationClockEvent" });
const InvitationClock = Html.component({
  name: "OrganizationInvitationClock",
  props: Schema.Struct({ expiresAt: Schema.Number }).annotate({
    identifier: "OrganizationInvitationClockProps",
  }),
  model: Schema.Null,
  message: ClockEvent,
  events: ClockEvent,
  restore: false,
}).make({
  init: () => null,
  update: ($, message) => $.emit(message),
  subscriptions: ({ props }) => [
    Subscription.make(
      `auth/OrganizationInvitationExpiry/${props.expiresAt}`,
      Stream.fromEffect(
        Effect.gen(function* () {
          let now = Date.now();
          while (now < props.expiresAt) {
            yield* Effect.sleep(Math.min(props.expiresAt - now, 2_147_483_647));
            now = Date.now();
          }
          return ClockEvent.Elapsed({ now });
        }),
      ),
    ),
  ],
  view: () => View.text(""),
});

const Switcher = Html.component({
  ...organizationSwitcherOptions,
  reads: {
    auth: { owner: AuthProviderState, optional: true },
    localeConfig: krakstackLocaleRead,
  },
  slots: ["triggerBadge", "menuActions", "unauthenticated"],
  queries: {
    session: {
      query: GetAuthSession,
      args: ({ props, reads }) =>
        globalThis.window &&
        (!reads.auth ||
          reads.auth.loadSession === false ||
          (props.baseUrl !== undefined && props.baseUrl !== reads.auth.baseUrl))
          ? { baseUrl: props.baseUrl ?? reads.auth?.baseUrl }
          : undefined,
      onChange: dataChanged,
      restore: false,
      dropPrevious: true,
    },
    organizations: {
      query: GetAuthOrganizations,
      args: ({ props, reads }) =>
        globalThis.window
          ? { baseUrl: props.baseUrl ?? reads.auth?.baseUrl }
          : undefined,
      onChange: dataChanged,
      restore: false,
      dropPrevious: true,
    },
    active: {
      query: GetActiveAuthOrganization,
      args: ({ props, reads }) =>
        globalThis.window
          ? { baseUrl: props.baseUrl ?? reads.auth?.baseUrl }
          : undefined,
      onChange: dataChanged,
      restore: false,
      dropPrevious: true,
    },
    invitations: {
      query: GetAuthInvitations,
      args: ({ props, reads }) =>
        globalThis.window
          ? { baseUrl: props.baseUrl ?? reads.auth?.baseUrl }
          : undefined,
      onChange: dataChanged,
      restore: false,
      dropPrevious: true,
    },
    members: {
      query: ListOrganizationMembers,
      args: (context) =>
        currentDialog(context.props, context.model) === "members"
          ? activeOrganizationArgs(context)
          : undefined,
      onChange: dataChanged,
      restore: false,
      dropPrevious: true,
    },
    organizationProjects: {
      query: ListOrganizationProjects,
      args: (context) =>
        context.model.menuOpen && !context.props.hideTrigger
          ? activeOrganizationArgs(context)
          : undefined,
      onChange: dataChanged,
      restore: false,
      dropPrevious: true,
    },
  },
}).make({
  ...organizationSwitcherBehaviours,
  view: (h, model) => {
    const { auth, localeConfig } = h.reads;
    const baseUrl = h.props.baseUrl ?? auth?.baseUrl;
    const provider = auth && auth.baseUrl === baseUrl ? auth : undefined;
    const sessionResult =
      provider?.loadSession !== false && provider
        ? provider.session
        : h.queries.session;
    const session = AsyncResult.getOrElse(
      AsyncResult.map(sessionResult, Redacted.value),
      () => null,
    );
    if (!session) return h.div.children(h.slots.unauthenticated);

    const locale =
      (h.props.locale ?? auth?.locale ?? localeConfig?.locale ?? "en")
        .toLowerCase()
        .split("-")[0] === "fr"
        ? "fr"
        : "en";
    const m = organizationMessageFns(
      organizationSwitcherMessages(h.props.messages, locale),
    );
    const security = ssoCopy({ locale, messages: h.props.messages });
    const activeResult =
      provider?.loadActiveOrganization && !provider.organizationId
        ? provider.activeOrganization
        : h.queries.active;
    const organizationsResult = provider?.loadOrganizations
      ? provider.organizations
      : h.queries.organizations;
    const invitationsResult = provider?.loadInvitations
      ? provider.invitations
      : h.queries.invitations;
    const active = AsyncResult.getOrElse(activeResult, () => null);
    const memberRows =
      AsyncResult.getOrElse(h.queries.members, () => null)?.members ?? [];
    const activeDisplay = organizationDisplay(active, m, baseUrl, locale);
    const capabilities = organizationCapabilities(
      active,
      session.user.id,
      Boolean(
        session.session.impersonatedBy ||
        session.session.impersonatedByOrganizationId,
      ),
      h.props.features,
    );
    const organizations = capabilities.canSwitch
      ? visibleOrganizations(
          AsyncResult.getOrElse(organizationsResult, () => []),
          h.props.allowedOrganizationIds,
        ).filter(({ id }) => id !== active?.id)
      : [];
    const invitations = pendingInvitations(
      AsyncResult.getOrElse(invitationsResult, () => []),
    );
    const expiresAt = nextInvitationExpiration(
      invitations,
      Math.max(model.invitationNow ?? 0, Date.now()),
    );
    const invitationClock =
      expiresAt === undefined
        ? undefined
        : InvitationClock(h, {
            key: String(expiresAt),
            props: { expiresAt },
            onEmit: ({ now }) => Message.InvitationClockAdvanced({ now }),
          });
    const dialog = currentDialog(h.props, model);
    const action = (value: typeof OrganizationAction.Type) =>
      Message.ActionRequested({ baseUrl, action: value });
    const open = (dialog: OrganizationSwitcherDialog | null) =>
      Message.DialogRequested({ dialog });
    const canDelete =
      deletionControlsEnabled &&
      active &&
      canDeleteOrganization(active, session.user.id);
    const brand = (
      organization: OrganizationSummary | null,
      placement: "trigger" | "header" | "item",
      loading = false,
    ) => {
      const display =
        organization === active
          ? activeDisplay
          : organizationDisplay(organization, m, baseUrl, locale);
      return AppBrand(h, {
        key: placement === "item" ? `item:${organization?.id}` : placement,
        props: {
          label: loading ? m.organization_loading() : display.name,
          subtitle: organizationSwitcherSubtitle(
            organization,
            display.subtitle,
            m,
          ),
          imageSrc: display.image || undefined,
          variant: placement === "item" ? undefined : "sidebar",
          className: classes.brand[placement],
          classNames:
            placement === "item"
              ? { visual: classes.brand.itemVisual }
              : undefined,
        },
        slots: {
          icon: Building2(h, {
            size: 16,
            className: placement === "item" ? "text-inherit!" : undefined,
          }),
        },
      });
    };
    const menuActions = [
      ...(capabilities.canCreate
        ? [
            {
              value: "create",
              label: m.organization_create_title(),
              icon: Plus,
              message: open("create"),
            },
          ]
        : []),
      ...(capabilities.canViewInvitations
        ? [
            {
              value: "invitations",
              label: m.organization_user_invitations_title(),
              icon: Mail,
              message: open("invitations"),
            },
          ]
        : []),
    ];
    const activeActions = active
      ? [
          {
            value: "copy",
            label: m.organization_copy_id(),
            icon: Copy,
            message: action(
              OrganizationAction.Copy({ organizationId: active.id }),
            ),
          },
          ...(capabilities.canUpdate
            ? [
                {
                  value: "manage",
                  label: m.organization_switcher_manage(),
                  icon: Pencil,
                  message: open("manage"),
                },
              ]
            : []),
          ...(capabilities.canManageSecurity
            ? [
                {
                  value: "security",
                  label: security.organization_security(),
                  icon: ShieldCheck,
                  message: open("security"),
                },
              ]
            : []),
          {
            value: "members",
            label: m.organization_members_title(),
            icon: Users,
            message: open("members"),
          },
          ...(capabilities.canManageApiKeys
            ? [
                {
                  value: "apiKeys",
                  label: m.user_button_api_keys(),
                  icon: KeyRound,
                  message: open("apiKeys"),
                },
              ]
            : []),
          ...(canDelete
            ? [
                {
                  value: "delete",
                  label: m.organization_delete_title(),
                  icon: Trash2,
                  message: Message.DeletionRequested({ open: true }),
                },
              ]
            : []),
        ]
      : [];
    const noOrganizations =
      organizationsResult._tag === "Initial"
        ? m.organization_loading()
        : AsyncResult.isFailure(organizationsResult) || !active
          ? m.organization_switcher_empty()
          : m.organization_switcher_no_other_organizations();
    const viewProjects = m.organization_projects_view();
    const projects =
      active &&
      associatedProjectsNoticeData(
        {
          baseUrl,
          target: { kind: "organization", organizationId: active.id },
          summary: m.organization_projects_summary(),
          viewLabel: viewProjects,
        },
        h.queries,
      );
    const projectListId = h.id("organization-projects");
    const size = h.props.size;
    const kitSize =
      size === "xs"
        ? "sm"
        : size === "icon-xs"
          ? "icon-sm"
          : size === "icon-lg"
            ? "icon"
            : (size ?? undefined);
    const trigger = h.props.hideTrigger
      ? null
      : Menu(h, {
          props: {
            open: model.menuOpen,
            items: [
              ...(projects
                ? [
                    {
                      value: "projects",
                      label: `${projects.summary} ${viewProjects}`,
                    },
                  ]
                : []),
              ...organizations.map((organization) => ({
                value: `org:${organization.id}`,
                label: organizationDisplay(organization, m, baseUrl, locale)
                  .name,
              })),
              ...(capabilities.canSwitch && !organizations.length
                ? [{ value: "empty", label: noOrganizations, disabled: true }]
                : []),
              ...[...menuActions, ...activeActions].map(({ value, label }) => ({
                value,
                label,
              })),
            ],
            side: h.props.side,
            align: "end",
            sideOffset: 4,
          },
          onEmit: (event) => {
            if (event._tag === "RequestedOpen")
              return Message.MenuRequested({ open: true });
            if (event._tag === "RequestedClose")
              return Message.MenuRequested({ open: false });
            if (event._tag !== "Picked") return;
            if (event.value === "projects") return Message.ProjectsToggled();
            const organization = organizations.find(
              ({ id }) => event.value === `org:${id}`,
            );
            return organization
              ? action(OrganizationAction.Switch({ organization }))
              : [...menuActions, ...activeActions].find(
                  (item) => item.value === event.value,
                )?.message;
          },
          view: (menu) => {
            const items = (
              entries: ReadonlyArray<{
                value: string;
                icon: typeof Mail;
                label: string;
              }>,
            ) =>
              entries.map(({ value, icon, label }) =>
                 MenuItem(h, menu, {
                   value,
                   variant: value === "delete" ? "destructive" : "default",
                 }).children(
                   icon(h, { size: 16, className: "text-inherit!" }),
                  h.span.class("flex-1").children(label),
                  value === "invitations" &&
                    invitations.length > 0 &&
                    h.span
                      .class(
                        "bg-secondary text-secondary-foreground rounded-full px-2 text-xs",
                      )
                      .children(String(invitations.length)),
                ),
              );
            return h.div.children(
              menu
                .trigger({
                  element: Button(h, {
                    variant: h.props.variant ?? "ghost",
                    size: kitSize,
                    class: cn(
                      classes.trigger,
                      size === undefined && classes.defaultTriggerSize,
                      h.slots.triggerBadge && "relative",
                      h.props.className,
                    ),
                  }).attrs({
                    "data-auth-slot": "organization-trigger",
                    "aria-label": active
                      ? `${activeDisplay.name} ${organizationSwitcherSubtitle(active, activeDisplay.subtitle, m)}`.trim()
                      : activeDisplay.name,
                  }),
                })
                .children(
                  h.slots.triggerBadge &&
                    h.span
                      .class(classes.triggerBadge)
                      .children(h.slots.triggerBadge),
                  brand(
                    active,
                    "trigger",
                    !active &&
                      (activeResult._tag === "Initial" || activeResult.waiting),
                  ),
                  ChevronsUpDown(h, {
                    size: 16,
                    className: classes.triggerIndicator,
                  }),
                ),
              MenuPositioner(h, menu, { class: "z-50" }).children(
                MenuPopup(h, menu, { class: classes.menu }).children(
                  brand(active, "header"),
                   projects &&
                     h.div.class(projectClasses.root).children(
                       h.div.class(projectClasses.details).children(
                         menu.item({
                           value: "projects",
                           closeOnClick: false,
                           element: h.div.class(
                             cn(
                               projectClasses.summary,
                               "w-fit rounded-sm focus-visible:outline-2 focus-visible:outline-ring",
                             ),
                           ),
                         })
                           .attrs({
                             "aria-expanded": model.projectsExpanded
                               ? "true"
                               : "false",
                             "aria-controls": projectListId,
                           })
                           .children(
                             projects.summary,
                             " ",
                             h.span
                               .class(projectClasses.viewLabel)
                               .children(viewProjects),
                           ),
                         h.ul
                           .attrs({
                             id: projectListId,
                             hidden: model.projectsExpanded ? undefined : "",
                             role: "list",
                           })
                           .class(
                             model.projectsExpanded ? projectClasses.list : "",
                           )
                           .children(
                             projects.projects.map(({ name }) =>
                               h.li.class(projectClasses.badge).children(name),
                             ),
                           ),
                       ),
                     ),
                  h.slots.menuActions,
                  capabilities.canSwitch && MenuSeparator(h, menu),
                  capabilities.canSwitch &&
                    (organizations.length
                      ? h.div
                          .class(
                            organizations.length > 5
                               ? classes.scrollOrganizationList
                              : "",
                          )
                          .children(
                            organizations.map((organization) =>
                              MenuItem(h, menu, {
                                value: `org:${organization.id}`,
                                class: "py-1.5",
                              }).children(brand(organization, "item")),
                            ),
                          )
                      : MenuItem(h, menu, { value: "empty" }).children(
                          noOrganizations,
                        )),
                  menuActions.length > 0 && MenuSeparator(h, menu),
                  items(menuActions),
                  activeActions.length > 0 && MenuSeparator(h, menu),
                  items(activeActions),
                ),
              ),
            );
          },
        });

    const titles = {
      create: [
        m.organization_create_title(),
        m.organization_create_description(),
      ],
      manage: [
        m.organization_switcher_manage(),
        m.organization_edit_description(),
      ],
      members: [
        m.organization_members_heading(),
        m.organization_members_dialog_description({ name: active?.name ?? "" }),
      ],
      invitations: [
        m.organization_user_invitations_title(),
        m.organization_user_invitations_description(),
      ],
      security: [
        security.organization_security(),
        security.organization_security_description(),
      ],
      apiKeys: [
        m.user_api_keys_title(),
        m.user_api_keys_organization_description({ name: active?.name ?? "" }),
      ],
    } as const;
    const enabled = {
      create: capabilities.canCreate,
      manage: active && capabilities.canUpdate,
      members: active,
      invitations: capabilities.canViewInvitations,
      security: active && capabilities.canManageSecurity,
      apiKeys: active && capabilities.canManageApiKeys,
    };
    const deleting = model.deleting && canDelete;
    if (!deleting && (!dialog || !enabled[dialog]))
      return h.div.children(trigger, invitationClock);

    const close = deleting
      ? Message.DeletionRequested({ open: false })
      : open(null);

    const button = (
      label: string,
      message: typeof Message.Type,
      variant: "default" | "outline" | "destructive" = "outline",
    ) =>
      Button(h, {
        variant,
        onPress: message,
        props: { type: "button", disabled: model.pending },
      }).children(label);
    const issue = model.result?.issue;
    const issueLabels = {
      Switch: "",
      Copy: "",
      Accept: m.organization_invitation_accept_error(),
      Reject: m.organization_invitation_reject_error(),
      Cancel: m.organization_invitation_cancel_error(),
      RemoveMember: m.organization_member_remove_error(),
      Leave: m.organization_member_leave_error(),
      Delete: m.organization_delete_error(),
    };
    const roleLabel = (role: (typeof organizationRoles)[number]) =>
      ({
        owner: m.organization_role_owner(),
        admin: m.organization_role_admin(),
        support: m.organization_role_support(),
        member: m.organization_role_member(),
      })[role];
    const invitationStatusLabel = (status: string) => {
      switch (status) {
        case "accepted":
          return m.organization_invitation_status_accepted();
        case "canceled":
          return m.organization_invitation_status_canceled();
        case "expired":
          return m.organization_invitation_status_expired();
        case "pending":
          return m.organization_invitation_status_pending();
        case "rejected":
          return m.organization_invitation_status_rejected();
        default:
          return status;
      }
    };
    const invitationCells = (invitation: {
      role?: string | undefined;
      status: string;
      expiresAt: Date;
    }) => ({
      role: roleLabel(normalizeOrganizationRole(invitation.role)),
      status: invitationStatusLabel(invitationDisplayStatus(invitation)),
      expires: invitation.expiresAt.toISOString(),
    });
    const invitationColumns: DataTableColumn[] = [
      { id: "role", type: "text", headerName: m.organization_member_role() },
      {
        id: "status",
        type: "text",
        headerName: m.organization_invitation_status(),
      },
      {
        id: "expires",
        type: "date",
        headerName: m.organization_invitation_expires(),
      },
    ];
    const invitationContent = () =>
      h.div.class(contentClass).children(
        AsyncResult.isFailure(invitationsResult) &&
          h.p
            .attr("role", "alert")
            .children(m.organization_invitations_load_error()),
        DataTable(h, {
          key: "received-invitations",
          props: {
            label: m.organization_invitations_heading(),
            locale,
            columnDefs: [
              {
                id: "organization",
                type: "text",
                headerName: m.organization_invitation_organization(),
              },
              ...invitationColumns,
            ],
            rowData: invitations.map((invitation) => {
              const label =
                invitation.organizationName ?? invitation.organizationId;
              return {
                id: invitation.id,
                label,
                cells: { organization: label, ...invitationCells(invitation) },
                actions: [
                  ...(!isInvitationExpired(invitation)
                    ? [
                        {
                          id: "accept",
                          name: m.organization_invitation_accept(),
                          disabled: model.pending,
                        },
                      ]
                    : []),
                  {
                    id: "reject",
                    name: m.organization_invitation_reject(),
                    disabled: model.pending,
                  },
                ],
              };
            }),
            status: {
              loading: invitationsResult._tag === "Initial",
              empty: m.organization_user_invitations_empty(),
            },
            features: { export: { baseName: "organization-invitations" } },
          },
          onEmit: (event) => {
            if (model.pending || event._tag !== "RowActionRequested") return;
            const invitation = invitations.find(({ id }) => id === event.rowId);
            if (!invitation) return;
            if (event.actionId === "accept" && !isInvitationExpired(invitation))
              return action(
                OrganizationAction.Accept({
                  invitationId: invitation.id,
                  restoreOrganizationId: !capabilities.canSwitch
                    ? active?.id
                    : undefined,
                }),
              );
            if (event.actionId === "reject")
              return action(
                OrganizationAction.Reject({ invitationId: invitation.id }),
              );
          },
        }),
        !issue &&
          model.result?.kind === "Accept" &&
          h.p
            .attr("role", "status")
            .children(m.organization_invitation_accepted()),
        !issue &&
          model.result?.kind === "Reject" &&
          h.p
            .attr("role", "status")
            .children(m.organization_invitation_rejected()),
      );
    const editingMember =
      capabilities.canUpdate &&
      active &&
      model.editingMember?.organizationId === active.id
        ? memberRows.find(({ id }) => id === model.editingMember?.memberId)
        : undefined;
    const memberRoleEditor = () =>
      active &&
      editingMember &&
      OrganizationMemberRolesForm(h, {
        key: `${active.id}:${editingMember.id}`,
        props: {
          organizationId: active.id,
          memberId: editingMember.id,
          role: editingMember.role,
          baseUrl,
          locale,
          messages: h.props.messages,
        },
        onEmit: () =>
          Message.MemberRoleEditorRequested({ organizationId: active.id }),
      });
    const inviting =
      dialog === "members" && capabilities.canUpdate && model.inviting;
    const members = () =>
      active &&
      (inviting
        ? inviteForm(active)
        : h.div.class("grid gap-5").children(OrganizationMembersTable(h, {
            key: active.id,
            props: {
              organizationId: active.id,
              organizationSlug: active.slug,
              baseUrl,
              locale,
              messages: h.props.messages,
              currentUserId: session.user.id,
              canManageMembers: capabilities.canUpdate,
              pending: model.pending,
            },
            onEmit: {
              EditRoles: ({ organizationId, memberId }) =>
                Message.MemberRoleEditorRequested({ organizationId, memberId }),
              Leave: ({ organizationId }) =>
                action(OrganizationAction.Leave({ organizationId })),
              Remove: ({ organizationId, memberId }) =>
                action(OrganizationAction.RemoveMember({ organizationId, memberId })),
            },
          }),
          OrganizationInvitationsTable(h, {
            key: active.id,
            props: {
              organizationId: active.id,
              organizationSlug: active.slug,
              baseUrl,
              locale,
              canManageMembers: capabilities.canUpdate,
              messages: h.props.messages,
              pending: model.pending,
            },
            onEmit: {
              CancelInvitation: ({ organizationId, invitationId }) =>
                capabilities.canUpdate && organizationId === active.id
                  ? action(OrganizationAction.Cancel({ organizationId, invitationId }))
                  : undefined,
            },
          }),
        ));
    const inviteForm = (organization: OrganizationSummary) =>
      OrganizationMemberInviteForm(h, {
        key: organization.id,
        props: { organizationId: organization.id, baseUrl, locale, messages: h.props.messages },
        onEmit: { Submit: () => Message.InviteFormRequested({ open: false }) },
      });
    const keyHeaderIds =
      !deleting && dialog === "apiKeys"
        ? { title: h.id("keys-title"), description: h.id("keys-description") }
        : undefined;
    const keys = () =>
      active &&
      capabilities.canManageApiKeys &&
      ApiKeyManagementPanelLive(h, {
        key: active.id,
        props: {
          scope: "organization",
          dialogHeaderIds: keyHeaderIds,
          ownerId: active.id,
          organizationName: active.name,
          organizationSlug: active.slug,
          baseUrl,
          locale,
          permissions:
            h.props.apiKeyPermissions ??
            provider?.access?.apiKeyPermissions.organization,
          messages: h.props.messages,
        },
      });
    const [title, description] = deleting
      ? [
          m.organization_delete_title(),
          m.organization_delete_description({ name: active.name }),
        ]
      : dialog === "members" && editingMember
        ? [
            m.organization_member_role_edit(),
            m.organization_member_role_description({
              name: editingMember.user.name,
            }),
          ]
          : inviting
            ? [
                m.organization_invite_member_title(),
                m.organization_invite_member_description(),
              ]
            : titles[dialog!];
    const panel = deleting
      ? h.div
          .class(contentClass)
          .children(
            active && AssociatedProjectsNotice(h, {
              key: JSON.stringify(["deletion", baseUrl, active.id]),
              props: {
                baseUrl,
                target: { kind: "organization", organizationId: active.id },
                expanded: true,
                summary: m.organization_projects_summary(),
                viewLabel: m.organization_projects_view(),
              },
            }),
            h.div
              .class("flex justify-end gap-2")
              .children(
                button(
                  m.organization_close(),
                  Message.DeletionRequested({ open: false }),
                ),
                button(
                  m.organization_delete_confirm(),
                  action(
                    OrganizationAction.Delete({ organizationId: active.id }),
                  ),
                  "destructive",
                ),
              ),
          )
      : dialog === "create"
        ? OrganizationCreateForm(h, {
            props: { baseUrl, locale, messages: h.props.messages, activateOnCreate: true },
            onEmit: {
              PendingChanged: ({ pending }) => Message.ProfilePendingChanged({ pending }),
              Submit: ({ organization }) => Message.OrganizationCreated({ organization }),
            },
          })
        : dialog === "manage" && active
          ? OrganizationProfileForm(h, {
              props: { baseUrl, locale, messages: h.props.messages, organization: active },
              onEmit: {
                PendingChanged: ({ pending }) => Message.ProfilePendingChanged({ pending }),
                Submit: dataChanged,
              },
            })
      : dialog === "members"
            ? editingMember
              ? memberRoleEditor()
              : members()
            : dialog === "invitations"
              ? invitationContent()
              : dialog === "security" && active
                ? OrganizationSecuritySettings(h, {
                    props: { baseUrl, organizationId: active.id, locale, messages: h.props.messages },
                  })
                : keys();
    const showMembersHeader = !deleting && dialog === "members";
    return h.div.children(
      trigger,
      invitationClock,
      Dialog(h, {
        props: { open: true },
        key: deleting ? "delete" : `${dialog}:${active?.id ?? ""}`,
        onEmit: ({ _tag }) =>
          _tag === "RequestedClose" && !model.pending ? close : undefined,
        view: (parts) =>
          parts.portal(h.div)?.children(
            DialogBackdrop(h, parts, { class: "z-50" }),
            DialogViewport(h, parts, { class: "z-50" }).children(
              DialogPopup(h, parts, {
                class: cn(
                  !deleting &&
                    (dialog === "members" ||
                      dialog === "apiKeys" ||
                      dialog === "security")
                    ? "max-h-[90vh] min-w-0 max-w-4xl overflow-y-auto"
                    : "max-h-[90vh] min-w-0 max-w-2xl overflow-y-auto",
                  showMembersHeader && scrollableDialogClasses.htmlBodyGap,
                ),
              })
                .attrs({
                  "aria-labelledby": keyHeaderIds?.title,
                  "aria-describedby": keyHeaderIds?.description,
                })
                .children(
                  DialogCloseIcon(h, parts, {
                    label: m.organization_close(),
                    disabled: model.pending || ((dialog === "create" || dialog === "manage") && model.profilePending === true),
                  }),
                  !keyHeaderIds &&
                    DialogHeader(h, {
                      class: showMembersHeader
                        ? `${scrollableDialogClasses.header} ${scrollableDialogClasses.htmlHeaderDivider}`
                        : dialogHeaderDivider,
                    }).children(
                      showMembersHeader &&
                        capabilities.canUpdate &&
                        (editingMember || inviting) &&
                        BackButton(h, {
                          label: m.organization_back(),
                          disabled: model.pending,
                          onPress:
                            editingMember && active
                              ? Message.MemberRoleEditorRequested({
                                  organizationId: active.id,
                                })
                              : Message.InviteFormRequested({ open: false }),
                        }),
                      DialogTitle(h, parts).children(title),
                      DialogDescription(h, parts).children(description),
                      showMembersHeader &&
                        capabilities.canUpdate &&
                        !editingMember &&
                        !inviting &&
                        Button(h, {
                          class: scrollableDialogClasses.action,
                          onPress: Message.InviteFormRequested({ open: true }),
                          props: { type: "button", disabled: model.pending },
                        }).children(
                          UserPlus(h, { size: 16 }),
                          m.organization_invite_member_title(),
                        ),
                    ),
                  panel,
                  issue &&
                    model.result &&
                    issueLabels[model.result.kind] &&
                    h.p
                      .attr("role", "alert")
                      .class("text-destructive text-sm")
                       .children(issueLabels[model.result.kind]),
                ),
            ),
          ) ?? h.div,
      }),
    );
  },
});

export const OrganizationSwitcher = Switcher.pipe(
  Component.provide([
    GetAuthSession.live,
    GetAuthOrganizations.live,
    GetActiveAuthOrganization.live,
    GetAuthInvitations.live,
    ListOrganizationMembers.live,
    ...associatedProjectsNoticeLayers,
    RunOrganizationAction.live,
  ]),
);
