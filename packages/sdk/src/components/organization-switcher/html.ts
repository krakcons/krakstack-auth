import {
  Button,
  FieldError,
  FieldLabel,
  FieldRoot,
  inputVariants,
} from "@krak-stack/registry/effectcn/form";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { AppBrand } from "@krak-stack/registry/app-brand/html";
import {
  DataTable as RegistryDataTable,
  type DataTableColumn,
  type DataTableRow,
} from "@krak-stack/registry/data-table/html";
import { CopyValue } from "@krak-stack/registry/copy-value/html";
import { EditingLocaleSwitcher } from "@krak-stack/registry/editing-locale-switcher/html";
import { FileInput } from "@krak-stack/registry/file-input/html";
import {
  AddContactMethod,
  ContactMethodRow,
  ContactMethodsGroup,
  ContactMethodsSection,
} from "../contact-methods/html.js";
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
  Users,
} from "@krak-stack/registry/lucide-effect";
import { Effect, Redacted, Schema, Stream } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, Subscription, UiSchema, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Dialog, Field, Menu } from "effect/ui/kit";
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
  normalizeOrganizationRoles,
  organizationRoles,
} from "../../roles.js";
import { SocialPlatform } from "../../schema.js";
import { assetUrl, cn } from "../utils.js";
import { organizationSwitcherClasses as classes } from "./classes.js";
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
import { organizationSsoMessages } from "../organization-sso-messages.js";
import { profileImageSizes } from "../profile-image.js";
import { m as translationsCopy } from "@/paraglide/messages";
import { OrganizationAction, RunOrganizationAction } from "./actions.js";
import {
  organizationDisplay,
  organizationSwitcherSubtitle,
  parseOrganizationMetadata,
} from "./display.js";
import {
  currentDialog,
  organizationCapabilities,
  OrganizationSwitcherMessage as Message,
  organizationSwitcherBehaviours,
  organizationSwitcherOptions,
  pendingInvitations,
  profileAction,
  visibleOrganizations,
} from "./index.js";
import {
  organizationMessageFns,
  organizationSwitcherMessages,
} from "./messages.js";
import {
  GetOrganizationSecurity,
  ListOrganizationMembers,
  ListOrganizationProjects,
  ListSentOrganizationInvitations,
} from "./queries.js";
import type {
  OrganizationSummary,
  OrganizationSwitcherDialog,
} from "./schema.js";
import {
  OrganizationMemberRoles,
  OrganizationProfileImageField,
  OrganizationProfileInput,
  type OrganizationContactGroup,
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

const memberDirectoryArgs = ({
  props,
  model,
  reads,
  queries,
}: {
  props: Parameters<typeof currentDialog>[0];
  model: Parameters<typeof currentDialog>[1];
  reads: { auth?: AuthProviderSharedState };
  queries: {
    active: AsyncResult.AsyncResult<
      import("../../auth/schema.js").FullAuthOrganization | null,
      unknown
    >;
  };
}) => {
  if (currentDialog(props, model) !== "members") return;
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
    security: {
      query: GetOrganizationSecurity,
      args: ({ props, reads, model, queries }) => {
        const baseUrl = props.baseUrl ?? reads.auth?.baseUrl;
        const provider =
          reads.auth?.baseUrl === baseUrl ? reads.auth : undefined;
        const active = AsyncResult.getOrElse(
          provider?.loadActiveOrganization && !provider.organizationId
            ? provider.activeOrganization
            : queries.active,
          () => null,
        );
        const session = AsyncResult.getOrElse(
          AsyncResult.map(
            provider && provider.loadSession !== false
              ? provider.session
              : queries.session,
            Redacted.value,
          ),
          () => null,
        );
        const canManage =
          session &&
          organizationCapabilities(
            active,
            session.user.id,
            Boolean(
              session.session.impersonatedBy ||
              session.session.impersonatedByOrganizationId,
            ),
          ).canManageSecurity;
        return currentDialog(props, model) === "security" && active && canManage
          ? {
              baseUrl,
              organizationId: active.id,
            }
          : undefined;
      },
      onChange: dataChanged,
      restore: false,
      dropPrevious: true,
    },
    members: {
      query: ListOrganizationMembers,
      args: memberDirectoryArgs,
      onChange: dataChanged,
      restore: false,
      dropPrevious: true,
    },
    sentInvitations: {
      query: ListSentOrganizationInvitations,
      args: memberDirectoryArgs,
      onChange: dataChanged,
      restore: false,
      dropPrevious: true,
    },
    projects: {
      query: ListOrganizationProjects,
      args: ({ props, reads, model, queries }) => {
        const active = AsyncResult.getOrElse(queries.active, () => null);
        return active && (model.menuOpen || model.deleting)
          ? {
              baseUrl: props.baseUrl ?? reads.auth?.baseUrl,
              organizationId: active.id,
            }
          : undefined;
      },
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
    const security = organizationSsoMessages[locale];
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
    const sentInvitations = pendingInvitations(
      AsyncResult.getOrElse(h.queries.sentInvitations, () => []),
    );
    const projects = AsyncResult.getOrElse(h.queries.projects, () => []);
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
      [...invitations, ...sentInvitations],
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
        slots: { icon: Building2(h, { size: 16 }) },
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
                MenuItem(h, menu, { value }).children(
                  icon(h, { size: 16 }),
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
                  projects.length > 1 &&
                    h.details.class("px-2 py-1.5 text-sm").children(
                      h.summary.class("cursor-pointer").children(
                        m.organization_projects_summary({
                          count: projects.length,
                        }),
                        " ",
                        m.organization_projects_view(),
                      ),
                      h.ul
                        .class("mt-2")
                        .children(
                          projects.map(({ name }) => h.li.children(name)),
                        ),
                    ),
                  h.slots.menuActions,
                  capabilities.canSwitch && MenuSeparator(h, menu),
                  capabilities.canSwitch &&
                    (organizations.length
                      ? h.div
                          .class(
                            organizations.length > 5
                              ? "max-h-64 overflow-y-auto overscroll-contain"
                              : "",
                          )
                          .children(
                            organizations.map((organization) =>
                              MenuItem(h, menu, {
                                value: `org:${organization.id}`,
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
      Create:
        issue === "slugConflict"
          ? m.organization_create_slug_conflict()
          : issue === "imageUpload"
            ? m.organization_logo_upload_error()
            : m.organization_create_error(),
      Manage:
        issue === "imageUpload"
          ? m.organization_logo_upload_error()
          : m.organization_update_error(),
      Accept: m.organization_invitation_accept_error(),
      Reject: m.organization_invitation_reject_error(),
      Cancel: m.organization_invitation_cancel_error(),
      Invite: m.organization_invite_error(),
      RemoveMember: m.organization_member_remove_error(),
      UpdateMemberRoles: m.organization_member_role_error(),
      Leave: m.organization_member_leave_error(),
      Delete: m.organization_delete_error(),
      SaveSso: security.sso_action_error(),
      VerifySso: security.sso_action_error(),
      EnableSso: security.sso_action_error(),
      RemoveSso: security.sso_action_error(),
    };
    const editingLocale = model.editingLocale ?? locale;
    const showEditingLocale =
      !deleting && (dialog === "create" || dialog === "manage");
    const profile = (organization?: OrganizationSummary) => {
      const metadata = parseOrganizationMetadata(organization?.metadata);
      const { translations } = metadata;
      const field = (
        name: string,
        label: string,
        value: string,
        error?: string,
        type = "text",
      ) =>
        Field(h, {
          key: name,
          props: { invalid: Boolean(error), disabled: model.pending },
          view: (field) =>
            FieldRoot(h, field).children(
              FieldLabel(h, field).children(label),
              field.control(
                h.input
                  .class(inputVariants())
                  .attrs({ name, value, type })
                  .on("input", dataChanged),
              ),
              error && FieldError(h, field)?.children(error),
            ),
        });
      const image = (
        name: typeof OrganizationProfileImageField.Type,
        label: string,
        stored: string | null | undefined,
      ) => {
        const draft = model.profileImages?.[name];
        const source = draft === undefined ? assetUrl(stored, baseUrl) : "";
        const size = name.endsWith("Logo")
          ? profileImageSizes.logo
          : profileImageSizes.icon;
        return h.fieldset
          .key(name)
          .attrs({ disabled: model.pending ? "" : undefined })
          .children(
            h.label
              .class("mb-2 block text-sm font-medium")
              .attr("for", h.id(name))
              .children(label),
            FileInput(h, {
              key: name,
              props: {
                id: h.id(name),
                name,
                title: label,
                accept: "image/*",
                canClear: !model.pending,
                file: draft ? Redacted.value(draft) : undefined,
                image: {
                  alt: "",
                  width: size.width,
                  height: size.height,
                  src: source || undefined,
                },
                locale,
              },
              onEmit: (event) => {
                if (model.pending) return;
                if (event._tag === "Change")
                  return Message.ProfileImageChanged({
                    field: name,
                    file: event.file,
                  });
                if (event._tag === "Clear")
                  return Message.ProfileImageChanged({
                    field: name,
                    file: null,
                  });
              },
            }),
            h.p.class("text-muted-foreground mt-2 text-xs").children(
              translationsCopy.profile_image_size_hint(
                {
                  width: String(size.suggestedWidth),
                  height: String(size.suggestedHeight),
                },
                { locale },
              ),
            ),
          );
      };
      const emails = [...(metadata.emails ?? [])];
      for (const translation of translations) {
        if (
          translation.contactEmail &&
          !emails.some(({ email }) => email === translation.contactEmail)
        )
          emails.push({
            email: translation.contactEmail,
            translations: [
              {
                locale: translation.locale,
                label: m.organization_contact_email_type(),
              },
            ],
          });
      }
      const defaults = { ...metadata, emails };
      const specs = {
        emails: [
          m.organization_contact_add_email(),
          { email: m.organization_contact_email_type() },
        ],
        phones: [
          m.organization_contact_add_phone(),
          {
            number: m.organization_contact_phone_type(),
            extension: m.organization_contact_extension(),
          },
        ],
        websites: [
          m.organization_contact_add_website(),
          { url: m.organization_contact_url() },
        ],
        socials: [
          m.organization_contact_add_social(),
          {
            url: m.organization_contact_url(),
            platform: m.organization_contact_platform(),
          },
        ],
        addresses: [
          m.organization_address_add(),
          {
            streetAddress: m.organization_address_street(),
            locality: m.organization_address_locality(),
            region: m.organization_address_region(),
            postalCode: m.organization_address_postal_code(),
            country: m.organization_address_country(),
          },
        ],
      } as const;
      const groups = [
        "emails",
        "phones",
        "websites",
        "socials",
        "addresses",
      ] as const;
      const rows = (group: typeof OrganizationContactGroup.Type) =>
        model.contacts?.[group] ??
        defaults[group]?.map((_, index) => index) ??
        [];
      const fieldName = (
        group: typeof OrganizationContactGroup.Type,
        row: number,
        key: string,
      ) => `${group}.${row}.${key}`;
      const languages = ["en", "fr"] as const;
      const contactRows = (group: typeof OrganizationContactGroup.Type) => {
        const [addLabel, attributes] = specs[group];
        const existing = rows(group);
        const next = Math.max(
          defaults[group]?.length ?? 0,
          ...existing.map((id) => id + 1),
        );
        const titles = {
          emails: m.organization_contact_email_type(),
          phones: m.organization_contact_phone_type(),
          websites: m.organization_contact_website_type(),
          socials: m.organization_contact_social_type(),
          addresses: undefined,
        };
        return ContactMethodsGroup(
          h,
          titles[group],
          ...existing.map((row) => {
            const initial = defaults[group]?.[row];
            const values = Schema.decodeUnknownOption(
              Schema.Record(Schema.String, Schema.Unknown),
            )(initial);
            return ContactMethodRow(
              h,
              {
                key: `${group}-${row}`,
                removeLabel: m.organization_contact_remove(),
                remove: Message.ContactRowChanged({
                  group,
                  row,
                  existing,
                  remove: true,
                }),
                disabled: model.pending,
              },
              ...Object.entries(attributes).map(([key, label]) => {
                const name = fieldName(group, row, key);
                const raw =
                  values._tag === "Some" ? values.value[key] : undefined;
                const value = Schema.is(Schema.String)(raw) ? raw : "";
                return key === "platform"
                  ? Field(h, {
                      key: name,
                      props: { disabled: model.pending },
                      view: (parts) =>
                        FieldRoot(h, parts).children(
                          FieldLabel(h, parts).children(label),
                          parts.control(
                            h.select
                              .class(inputVariants())
                              .attr("name", name)
                              .children(
                                SocialPlatform.literals.map((platform) =>
                                  h.option
                                    .attrs({
                                      value: platform,
                                      selected:
                                        platform === (value || "facebook")
                                          ? ""
                                          : undefined,
                                    })
                                    .children(platform),
                                ),
                              ),
                          ),
                        ),
                    })
                  : field(
                      name,
                      label,
                      value,
                      undefined,
                      key === "email"
                        ? "email"
                        : key === "url"
                          ? "url"
                          : "text",
                    );
              }),
              ...languages.map((language) =>
                h.div
                  .key(language)
                  .class(language === editingLocale ? "contents" : "hidden")
                  .children(
                    field(
                      fieldName(group, row, language),
                      m.organization_contact_label(),
                      initial?.translations.find(
                        ({ locale }) => locale === language,
                      )?.label ?? "",
                    ),
                  ),
              ),
            );
          }),
          AddContactMethod(h, {
            label: addLabel,
            add: Message.ContactRowChanged({
              group,
              row: next,
              existing,
              remove: false,
            }),
            disabled: model.pending,
          }),
        ).key(group);
      };
      return h.form
        .class(contentClass)
        .attr("novalidate", "")
        .on("submit", ({ fields }) => {
          const contactValues = (group: typeof OrganizationContactGroup.Type) =>
            rows(group).flatMap((row) => {
              const [addLabel, attributes] = specs[group];
              const values = Object.fromEntries(
                Object.keys(attributes).flatMap((key) => {
                  const value = fields[fieldName(group, row, key)]?.trim();
                  return value ? [[key, value]] : [];
                }),
              );
              if (
                !Object.keys(values).some(
                  (key) => key !== "platform" && key !== "extension",
                )
              )
                return [];
              const translations = languages.flatMap((language) => {
                const label = fields[fieldName(group, row, language)]?.trim();
                return label ? [{ locale: language, label }] : [];
              });
              return [
                {
                  ...values,
                  translations: translations.length
                    ? translations
                    : [{ locale, label: addLabel }],
                },
              ];
            });
          const decoded = Schema.decodeUnknownOption(OrganizationProfileInput)({
            enName: fields.enName ?? "",
            frName: fields.frName ?? "",
            slug: fields.slug ?? "",
            ...Object.fromEntries(
              groups.map((group) => [group, contactValues(group)]),
            ),
          });
          if (decoded._tag === "None")
            return Message.InvalidProfile({ field: "contacts" });
          const prepared = profileAction(
            decoded.value,
            locale,
            organization,
            model.profileImages,
          );
          return prepared._tag === "InvalidProfile"
            ? prepared
            : action(prepared);
        })
        .children(
          h.div
            .class("grid gap-1.5")
            .children(
              h.h3.class("font-medium").children(m.organization_profile()),
              h.p
                .class("text-muted-foreground text-sm")
                .children(m.organization_translation_description()),
            ),
          // Hidden fields stay mounted and enabled so both language drafts are submitted.
          languages.map((language) => {
            const translation = translations.find(
              ({ locale }) => locale === language,
            );
            return h.fieldset
              .key(language)
              .class(language === editingLocale ? "contents" : "hidden")
              .children(
                field(
                  `${language}Name`,
                  m.organization_translation_name(),
                  translation?.name ??
                    (language === "en" ? (organization?.name ?? "") : ""),
                  language === "en" && model.invalidName
                    ? m.organization_name_required()
                    : undefined,
                ),
                image(
                  `${language}Logo`,
                  m.organization_logo(),
                  translation?.logo,
                ),
                image(
                  `${language}Icon`,
                  m.organization_icon(),
                  translation?.icon,
                ),
              );
          }),
          h.hr.class("my-2 border-border"),
          field(
            "slug",
            m.organization_slug(),
            organization?.slug ?? "",
            model.invalidSlug ? m.organization_slug_required() : undefined,
          ),
          h.hr.class("my-2 border-border"),
          ContactMethodsSection(
            h,
            { title: m.organization_contact() },
            ...groups.filter((group) => group !== "addresses").map(contactRows),
          ),
          h.hr.class("my-2 border-border"),
          ContactMethodsSection(
            h,
            { title: m.organization_address() },
            contactRows("addresses"),
          ),
          model.invalidContacts &&
            h.p
              .attr("role", "alert")
              .class("text-destructive text-sm")
              .children(m.organization_contact_invalid()),
          Button(h, {
            props: { type: "submit", disabled: model.pending },
            loading: model.pending,
          }).children(
            organization
              ? m.organization_save()
              : m.organization_create_title(),
          ),
        );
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
      h.form
        .class(contentClass)
        .on("submit", ({ entries }) => {
          const roles = Schema.decodeUnknownOption(OrganizationMemberRoles)(
            entries
              .filter(([name]) => name === "roles")
              .map(([, role]) => role),
          );
          return roles._tag === "Some"
            ? action(
                OrganizationAction.UpdateMemberRoles({
                  organizationId: active.id,
                  memberId: editingMember.id,
                  roles: roles.value,
                }),
              )
            : Message.InvalidRoles();
        })
        .children(
          h.fieldset.class(contentClass).children(
            h.legend
              .class("font-medium")
              .children(m.organization_member_role()),
            organizationRoles.map((role) =>
              Field(h, {
                key: role,
                props: { disabled: model.pending },
                view: (field) =>
                  FieldRoot(h, field).children(
                    field.control(
                      h.input
                        .attrs({
                          type: "checkbox",
                          name: "roles",
                          value: role,
                          checked: normalizeOrganizationRoles(
                            editingMember.role,
                          ).includes(role)
                            ? ""
                            : undefined,
                        })
                        .on("change", dataChanged),
                    ),
                    FieldLabel(h, field).children(roleLabel(role)),
                  ),
              }),
            ),
          ),
          model.invalidRoles &&
            h.p
              .attr("role", "alert")
              .class("text-destructive text-sm")
              .children(m.organization_member_role_error()),
          h.div.class("flex justify-end gap-2").children(
            button(
              m.organization_back(),
              Message.MemberRoleEditorRequested({
                organizationId: active.id,
              }),
            ),
            Button(h, {
              props: { type: "submit", disabled: model.pending },
              loading: model.pending,
            }).children(m.organization_member_role_save()),
          ),
        );
    const inviting =
      dialog === "members" && capabilities.canUpdate && model.inviting;
    const members = () =>
      active &&
      (inviting
        ? inviteForm(active)
        : h.div.class(contentClass).children(
            h.h3
              .class("font-medium")
              .children(m.organization_members_heading()),
            h.p
              .class("text-muted-foreground text-sm")
              .children(m.organization_members_description()),
            DataTable(h, {
              key: `members:${active.id}`,
              props: {
                label: m.organization_members_heading(),
                locale,
                columnDefs: [
                  {
                    id: "user",
                    type: "reference",
                    headerName: m.organization_member_user(),
                  },
                  {
                    id: "roles",
                    type: "list",
                    headerName: m.organization_member_role(),
                  },
                  {
                    id: "joined",
                    type: "date",
                    headerName: m.organization_member_joined(),
                  },
                ],
                rowData: memberRows.map((member): DataTableRow => {
                  const roles = normalizeOrganizationRoles(member.role);
                  return {
                    id: member.id,
                    label: member.user.name,
                    cells: {
                      user: {
                        label: member.user.name,
                        description: member.user.email,
                        imageSrc:
                          assetUrl(member.user.image, baseUrl) || undefined,
                      },
                      roles: roles.map((role) => ({
                        value: role,
                        label: roleLabel(role),
                      })),
                      joined: member.createdAt.toISOString(),
                    },
                    actions: [
                      ...(capabilities.canUpdate
                        ? [
                            {
                              id: "roles",
                              name: m.organization_member_role_edit(),
                              disabled: model.pending,
                            },
                          ]
                        : []),
                      ...(member.userId === session.user.id
                        ? [
                            {
                              id: "leave",
                              name: m.organization_member_leave(),
                              variant: "destructive" as const,
                              disabled: model.pending,
                            },
                          ]
                        : capabilities.canUpdate && !roles.includes("owner")
                          ? [
                              {
                                id: "remove",
                                name: m.organization_member_remove(),
                                variant: "destructive" as const,
                                disabled: model.pending,
                              },
                            ]
                          : []),
                    ],
                  };
                }),
                features: { export: { baseName: `${active.slug}-members` } },
                status: {
                  empty: m.organization_members_empty(),
                  loading: h.queries.members._tag === "Initial",
                  error: AsyncResult.isFailure(h.queries.members)
                    ? m.organization_members_load_error()
                    : undefined,
                },
              },
              onEmit: (event) => {
                if (model.pending || event._tag !== "RowActionRequested")
                  return;
                const member = memberRows.find(({ id }) => id === event.rowId);
                if (!member) return;
                if (event.actionId === "roles" && capabilities.canUpdate)
                  return Message.MemberRoleEditorRequested({
                    organizationId: active.id,
                    memberId: member.id,
                  });
                if (
                  event.actionId === "leave" &&
                  member.userId === session.user.id
                )
                  return action(
                    OrganizationAction.Leave({ organizationId: active.id }),
                  );
                if (
                  event.actionId === "remove" &&
                  capabilities.canUpdate &&
                  member.userId !== session.user.id &&
                  !normalizeOrganizationRoles(member.role).includes("owner")
                )
                  return action(
                    OrganizationAction.RemoveMember({
                      organizationId: active.id,
                      memberId: member.id,
                    }),
                  );
              },
            }),
            h.h3
              .class("font-medium")
              .children(m.organization_invitations_heading()),
            h.p
              .class("text-muted-foreground text-sm")
              .children(m.organization_invitations_description()),
            DataTable(h, {
              key: `sent-invitations:${active.id}`,
              props: {
                label: m.organization_invitations_heading(),
                locale,
                columnDefs: [
                  {
                    id: "email",
                    type: "text",
                    headerName: m.organization_member_email(),
                  },
                  ...invitationColumns,
                ],
                rowData: sentInvitations.map((invitation) => ({
                  id: invitation.id,
                  label: invitation.email,
                  cells: {
                    email: invitation.email,
                    ...invitationCells(invitation),
                  },
                  actions:
                    capabilities.canUpdate &&
                    invitation.status === "pending" &&
                    !isInvitationExpired(invitation)
                      ? [
                          {
                            id: "cancel",
                            name: m.organization_invitation_cancel(),
                            disabled: model.pending,
                          },
                        ]
                      : [],
                })),
                features: {
                  export: { baseName: `${active.slug}-invitations` },
                },
                status: {
                  empty: m.organization_invitations_empty(),
                  loading: h.queries.sentInvitations._tag === "Initial",
                  error: AsyncResult.isFailure(h.queries.sentInvitations)
                    ? m.organization_invitations_load_error()
                    : undefined,
                },
              },
              onEmit: (event) => {
                if (
                  model.pending ||
                  !capabilities.canUpdate ||
                  event._tag !== "RowActionRequested" ||
                  event.actionId !== "cancel"
                )
                  return;
                const invitation = sentInvitations.find(
                  ({ id }) => id === event.rowId,
                );
                if (
                  invitation?.status === "pending" &&
                  !isInvitationExpired(invitation)
                )
                  return action(
                    OrganizationAction.Cancel({
                      invitationId: invitation.id,
                      organizationId: active.id,
                    }),
                  );
              },
            }),
          ));
    const inviteForm = (organization: OrganizationSummary) =>
      h.form
        .class(
          "grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end",
        )
        .on("submit", ({ fields }) =>
          fields.email?.trim()
            ? action(
                OrganizationAction.Invite({
                  organizationId: organization.id,
                  email: fields.email.trim(),
                  role:
                    fields.role === "support"
                      ? "member"
                      : normalizeOrganizationRole(fields.role),
                }),
              )
            : undefined,
        )
        .children(
          Field(h, {
            key: "invite-email",
            props: { disabled: model.pending },
            view: (field) =>
              FieldRoot(h, field).children(
                FieldLabel(h, field).children(m.organization_member_email()),
                field.control(
                  h.input.class(inputVariants()).attrs({
                    name: "email",
                    type: "email",
                    required: "",
                    placeholder: "teammate@example.com",
                  }),
                ),
              ),
          }),
          Field(h, {
            key: "invite-role",
            props: { disabled: model.pending },
            view: (field) =>
              FieldRoot(h, field).children(
                FieldLabel(h, field).children(m.organization_member_role()),
                field.control(
                  h.select
                    .class(inputVariants())
                    .attr("name", "role")
                    .children(
                      organizationRoles.map((role) =>
                        h.option
                          .attrs({
                            value: role,
                            selected: role === "member" ? "" : undefined,
                          })
                          .children(roleLabel(role)),
                      ),
                    ),
                ),
              ),
          }),
          Button(h, {
            props: { type: "submit", disabled: model.pending },
          }).children(m.organization_invite_member_title()),
        );
    const close = deleting
      ? Message.DeletionRequested({ open: false })
      : open(null);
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
    const sso = () =>
      active &&
      AsyncResult.match(h.queries.security, {
        onInitial: () =>
          h.p.attr("role", "status").children(security.sso_loading()),
        onFailure: () =>
          h.p.attr("role", "alert").children(security.sso_load_error()),
        onSuccess: ({ value }) => {
          const organizationId = active.id;
          if (value && model.confirmingSsoRemoval === organizationId)
            return h.div
              .class(contentClass)
              .children(
                h.p.children(security.sso_remove_warning()),
                h.div
                  .class("flex justify-end gap-2")
                  .children(
                    button(
                      security.sso_cancel(),
                      Message.SsoRemovalRequested({}),
                    ),
                    button(
                      security.sso_remove_confirm(),
                      action(OrganizationAction.RemoveSso({ organizationId })),
                      "destructive",
                    ),
                  ),
              );
          const textField = (
            name: string,
            label: string,
            currentValue?: string,
            type = "text",
            locked = false,
          ) =>
            Field(h, {
              key:
                name === "clientSecret"
                  ? `${name}:${model.ssoSaveVersion ?? 0}`
                  : name,
              props: { disabled: model.pending || locked },
              view: (field) =>
                FieldRoot(h, field).children(
                  FieldLabel(h, field).children(label),
                  field.control(
                    h.input.class(inputVariants()).attrs({
                      name,
                      value: currentValue,
                      type,
                      required:
                        name === "clientSecret" && Boolean(value)
                          ? undefined
                          : "",
                      autocomplete:
                        name === "clientSecret" ? "new-password" : "off",
                    }),
                  ),
                ),
            });
          return h.div.class(contentClass).children(
            h.h3.class("font-medium").children(security.sso_settings_title()),
            value &&
              h.p
                .attr("role", "status")
                .children(
                  value.enabled
                    ? security.sso_status_enabled()
                    : security.sso_status_disabled(),
                ),
            h.p
              .class("text-muted-foreground text-sm")
              .children(security.sso_settings_description()),
            h.form
              .class(contentClass)
              .on("submit", ({ fields }) => {
                const issuer = value?.issuer ?? fields.issuer?.trim();
                const domain = value?.domain ?? fields.domain?.trim();
                const clientId = fields.clientId?.trim();
                return issuer && domain && clientId
                  ? action(
                      OrganizationAction.SaveSso({
                        settings: Redacted.make({
                          organizationId,
                          issuer,
                          domain,
                          clientId,
                          clientSecret: fields.clientSecret || undefined,
                        }),
                      }),
                    )
                  : undefined;
              })
              .children(
                textField(
                  "issuer",
                  security.sso_issuer(),
                  value?.issuer,
                  "url",
                  Boolean(value),
                ),
                textField(
                  "domain",
                  security.sso_domain(),
                  value?.domain,
                  "text",
                  Boolean(value),
                ),
                textField(
                  "clientId",
                  security.sso_client_id(),
                  value?.clientId,
                ),
                textField(
                  "clientSecret",
                  security.sso_client_secret(),
                  undefined,
                  "password",
                ),
                h.p
                  .class("text-muted-foreground text-sm")
                  .children(
                    value
                      ? security.sso_update_help()
                      : security.sso_save_help(),
                  ),
                Button(h, {
                  props: { type: "submit", disabled: model.pending },
                }).children(security.sso_save()),
              ),
            value &&
              h.div.class(contentClass).children(
                value.callbackURL &&
                  h.div.class(contentClass).children(
                    CopyValue(h, {
                      key: "sso-callback",
                      props: {
                        value: Redacted.make(value.callbackURL),
                        label: security.sso_callback(),
                        locale,
                      },
                    }),
                  ),
                h.p.children(
                  value.domainVerified
                    ? security.sso_verified()
                    : security.sso_unverified(),
                ),
                value.verificationToken &&
                  h.dl.children(
                    h.div.children(
                      CopyValue(h, {
                        key: "sso-dns-name",
                        props: {
                          value: Redacted.make(value.verificationName),
                          label: security.sso_dns_name(),
                          locale,
                        },
                      }),
                    ),
                    h.div.children(
                      CopyValue(h, {
                        key: "sso-dns-token",
                        props: {
                          value: Redacted.make(value.verificationToken),
                          label: security.sso_dns_value(),
                          locale,
                        },
                      }),
                    ),
                  ),
                h.div.class("flex flex-wrap gap-2").children(
                  !value.domainVerified &&
                    button(
                      security.sso_verify(),
                      action(OrganizationAction.VerifySso({ organizationId })),
                    ),
                  value.domainVerified &&
                    button(
                      value.enabled
                        ? security.sso_disable()
                        : security.sso_enable(),
                      action(
                        OrganizationAction.EnableSso({
                          organizationId,
                          enabled: !value.enabled,
                        }),
                      ),
                    ),
                  button(
                    security.sso_remove(),
                    Message.SsoRemovalRequested({ organizationId }),
                    "destructive",
                  ),
                ),
              ),
          );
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
        : dialog === "security" &&
            active &&
            model.confirmingSsoRemoval === active.id
          ? [
              security.sso_remove_title(),
              security.organization_security_description(),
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
            projects.length > 0 &&
              h.ul
                .class("text-muted-foreground text-sm")
                .children(projects.map(({ name }) => h.li.children(name))),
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
        ? profile()
        : dialog === "manage" && active
          ? profile(active)
          : dialog === "members"
            ? editingMember
              ? memberRoleEditor()
              : members()
            : dialog === "invitations"
              ? invitationContent()
              : dialog === "security"
                ? sso()
                : keys();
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
                class:
                  !deleting &&
                  (dialog === "members" ||
                    dialog === "apiKeys" ||
                    dialog === "security")
                    ? "max-h-[90vh] min-w-0 max-w-4xl overflow-y-auto"
                    : "max-h-[90vh] min-w-0 max-w-2xl overflow-y-auto",
              })
                .attrs({
                  "aria-labelledby": keyHeaderIds?.title,
                  "aria-describedby": keyHeaderIds?.description,
                })
                .children(
                  DialogCloseIcon(h, parts, {
                    label: m.organization_close(),
                    disabled: model.pending,
                  }),
                  !keyHeaderIds &&
                    DialogHeader(h, { class: dialogHeaderDivider }).children(
                      h.div
                        .class("flex flex-wrap items-end justify-between gap-4")
                        .children(
                          h.div
                            .class("grid min-w-0 gap-1.5")
                            .children(
                              DialogTitle(h, parts).children(title),
                              DialogDescription(h, parts).children(description),
                            ),
                          showEditingLocale &&
                            EditingLocaleSwitcher(h, {
                              props: {
                                value: editingLocale,
                                locales: ["en", "fr"],
                                locale,
                              },
                              onEmit: ({ value }) =>
                                !model.pending &&
                                (value === "en" || value === "fr")
                                  ? Message.EditingLocaleChanged({
                                      locale: value,
                                    })
                                  : undefined,
                            }),
                          !deleting &&
                            dialog === "members" &&
                            !editingMember &&
                            capabilities.canUpdate &&
                            button(
                              inviting
                                ? m.organization_back()
                                : m.organization_invite_member_title(),
                              Message.InviteFormRequested({ open: !inviting }),
                              inviting ? "outline" : "default",
                            ),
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
    GetOrganizationSecurity.live,
    ListOrganizationMembers.live,
    ListSentOrganizationInvitations.live,
    ListOrganizationProjects.live,
    RunOrganizationAction.live,
  ]),
);
