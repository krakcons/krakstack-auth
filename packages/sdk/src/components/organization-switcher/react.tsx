import {
  currentOrganizationLocale,
  organizationDisplay,
  organizationSwitcherSubtitle,
} from "./display.js";
import {
  getLocale,
  organizationMessageFns,
  organizationSwitcherMessages,
  type OrganizationSwitcherMessages,
} from "./messages.js";
import type {
  OrganizationSummary,
  OrganizationSwitcherDialog,
  OrganizationSwitcherProps as SharedProps,
} from "./schema.js";
import {
  currentDialog,
  organizationCapabilities,
  organizationSwitcherBehaviours,
  organizationSwitcherOptions,
  OrganizationSwitcherMessage,
  pendingInvitations,
  visibleOrganizations as filterOrganizations,
} from "./index.js";
import { Component } from "effect/ui";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { OrganizationAction, RunOrganizationAction } from "./actions.js";
import type {
  AuthInvitation,
  AuthMember,
  AuthOrganization,
} from "../../auth/schema.js";
import { Effect, Option, Predicate, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import type { OrganizationLocale } from "../../schema.js";
import { GetInvitationOrganizationProfile } from "./queries.js";
import {
  ArrowLeft,
  Building2,
  Check,
  ChevronsUpDown,
  Copy,
  KeyRound,
  Mail,
  PencilIcon,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  type ComponentProps,
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useState,
} from "react";

import { type DataTableColDef } from "@krak-stack/registry/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertDialog } from "@/components/ui/alert-dialog";
import { Dialog } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { normalizeOrganizationRole } from "../../roles.js";

import { authHttpClient } from "../auth-client-api.js";
import { adminOrganizationsMessages } from "../admin-organizations/react.js";
import { deletionControlsEnabled } from "../deletion-visibility.js";
import { canDeleteOrganization } from "../organization-deletion-request.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import { useStandaloneAuthQueries } from "../auth-provider/view.js";
import { useAuth } from "../auth-provider/react.js";
import { ApiKeyManagementPanel } from "../api-key-management/react.js";
import { useOpenedOnce } from "../hooks.js";
import {
  ScrollableDialogBody,
  ScrollableDialogContent,
  ScrollableDialogHeader,
} from "../scrollable-dialog.js";
import {
  invitationDisplayStatus,
  isInvitationExpired,
  useInvitationExpirationClock,
} from "../invitation-expiration.js";
import { assetUrl, cn } from "../utils.js";
import { organizationSwitcherClasses as classes } from "./classes.js";
import {
  AuthUIStylesContext,
  AppBrand,
  DataTable,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  type AuthUIClassNames,
} from "../appearance.js";
import { AssociatedProjectsNotice } from "../associated-projects-notice/react.js";
import { OrganizationCreateForm } from "../organization-create-form/react.js";
import { OrganizationProfileForm } from "../organization-profile-form/react.js";
import { OrganizationSecuritySettings } from "../organization-security-settings/react.js";
import { OrganizationMemberInviteForm } from "../organization-member-invite-form/react.js";
import { OrganizationMemberRolesForm } from "../organization-member-roles-form/react.js";
import { OrganizationMembersTable } from "../organization-members-table/react.js";
import { OrganizationInvitationsTable } from "../organization-invitations-table/react.js";
import { ssoCopy } from "../organization-security-settings/index.js";

const OrganizationMessagesContext = createContext(
  organizationMessageFns(organizationSwitcherMessages()),
);
const useOrganizationMessages = () => useContext(OrganizationMessagesContext);

export type { AuthUIClassNames } from "../appearance.js";
export type {
  OrganizationSwitcherDialog,
  OrganizationSwitcherFeatures,
} from "./schema.js";
export type { OrganizationSwitcherMessages } from "./messages.js";

export type OrganizationSwitcherProps = Omit<
  SharedProps,
  "variant" | "size" | "messages"
> & {
  classNames?: AuthUIClassNames;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  messages?: OrganizationSwitcherMessages;
  triggerBadge?: ReactNode;
  menuActions?: ReactNode;
  renderUnauthenticated?: () => ReactNode;
  onChange?: (organization: OrganizationSummary | null) => void;
  onCreate?: (organization: OrganizationSummary) => void;
  onDialogChange?: (dialog: OrganizationSwitcherDialog | null) => void;
};

type OrganizationMemberSummary = AuthMember;
type OrganizationInvitationSummary = AuthInvitation;
type UserInvitationSummary = OrganizationInvitationSummary;
type OrganizationMemberRow = Omit<OrganizationMemberSummary, "role"> & {
  role: string;
};

const InvitationProfileProps = GetInvitationOrganizationProfile.args;
const InvitationProfileModel = React.component({
  name: "InvitationOrganizationProfile",
  props: InvitationProfileProps,
  model: Schema.Null,
  message: Schema.Never,
  queries: {
    profile: {
      query: GetInvitationOrganizationProfile,
      args: ({ props }: { props: typeof InvitationProfileProps.Type }) => props,
      dropPrevious: true,
      restore: false,
    },
  },
  restore: false,
})
  .make({
    init: () => null,
    update: () => null,
  })
  .pipe(Component.provide(GetInvitationOrganizationProfile.live));

const OrganizationFailure = Schema.Struct({
  code: Schema.optional(Schema.String),
  message: Schema.optional(Schema.String),
});

const organizationFailureMessage = (cause: unknown, fallback: string) => {
  const decoded = Schema.decodeUnknownOption(OrganizationFailure)(cause);
  return Option.isSome(decoded)
    ? (decoded.value.message ?? fallback)
    : fallback;
};

const organizationRoleLabel = (
  role: string,
  m: ReturnType<typeof organizationMessageFns>,
) => {
  switch (normalizeOrganizationRole(role)) {
    case "owner":
      return m.organization_role_owner();
    case "admin":
      return m.organization_role_admin();
    case "support":
      return m.organization_role_support();
    case "member":
      return m.organization_role_member();
  }
};

const invitationStatusLabel = (
  status: string,
  m: ReturnType<typeof organizationMessageFns>,
) => {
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

const formatOrganizationDate = (date: Date | string) =>
  new Intl.DateTimeFormat(getLocale(), { dateStyle: "medium" }).format(
    new Date(date),
  );

const DialogModel = React.component(organizationSwitcherOptions)
  .make(organizationSwitcherBehaviours)
  .pipe(Component.provide(RunOrganizationAction.live));

export const OrganizationSwitcher = (props: OrganizationSwitcherProps) => (
  <AuthUIStylesContext.Provider value={props.classNames}>
    <OrganizationSwitcherContent {...props} />
  </AuthUIStylesContext.Provider>
);

const OrganizationSwitcherContent = ({
  classNames,
  variant = "ghost",
  size,
  triggerBadge,
  locale: providedLocale,
  baseUrl: providedBaseUrl,
  side = "bottom",
  className,
  defaultDialog = null,
  features,
  hideTrigger = false,
  menuActions,
  renderUnauthenticated,
  allowedOrganizationIds,
  messages,
  dialog: controlledDialog,
  onChange,
  onCreate,
  onDialogChange,
  apiKeyPermissions,
}: OrganizationSwitcherProps) => {
  const auth = useAuth();
  const baseUrl = providedBaseUrl ?? auth?.baseUrl;
  const providerSession =
    auth?.baseUrl === baseUrl ? auth?.sessionResult : undefined;
  const { model, sessionResult: standaloneSession } = useStandaloneAuthQueries({
    baseUrl,
    loadSession: providerSession === undefined,
    loadOrganizations: true,
    loadActiveOrganization: true,
    loadInvitations: true,
  });
  const locale =
    (providedLocale ?? auth?.locale ?? getLocale())
      .toLowerCase()
      .split("-")[0] === "fr"
      ? "fr"
      : "en";
  const security = ssoCopy({ locale, messages });

  const labels = organizationSwitcherMessages(messages, locale);
  const m = organizationMessageFns(labels);
  const sessionResult = providerSession ?? standaloneSession;
  const {
    organizations: organizationsResult,
    activeOrganization: activeOrganizationResult,
    invitations: invitationsResult,
  } = model;
  const session = AsyncResult.match(sessionResult, {
    onInitial: () => null,
    onFailure: () => null,
    onSuccess: ({ value }) => value,
  });
  const activeOrganization = AsyncResult.match(activeOrganizationResult, {
    onInitial: () => null,
    onFailure: () => null,
    onSuccess: ({ value }) => value,
  });
  const organizations = AsyncResult.match(organizationsResult, {
    onInitial: () => Array<AuthOrganization>(),
    onFailure: () => Array<AuthOrganization>(),
    onSuccess: ({ value }) => Array.from(value),
  });
  const organizationsError = AsyncResult.match(organizationsResult, {
    onInitial: () => null,
    onFailure: () => m.organization_switcher_empty(),
    onSuccess: () => null,
  });
  const setActiveOrganization = (organizationId: string) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.auth.organizationSetActive({
          payload: { organizationId },
        }),
      ),
    );
  const dialogProps = { defaultDialog, dialog: controlledDialog };
  const dialogState = React.useView(DialogModel, dialogProps, {
    onEmit: (event) => {
      if (event._tag === "DialogChanged") onDialogChange?.(event.dialog);
    },
  });
  const { send: sendDialog } = dialogState;
  const onProfilePendingChange = useCallback(
    (pending: boolean) =>
      sendDialog(
        OrganizationSwitcherMessage.ProfilePendingChanged({ pending }),
      ),
    [sendDialog],
  );
  const [deletingOrganization, setDeletingOrganization] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const deletionLabels = adminOrganizationsMessages(auth?.locale ?? "en");
  const dialog = currentDialog(dialogProps, dialogState.model);
  const userInvitations = AsyncResult.match(invitationsResult, {
    onInitial: () => [],
    onFailure: () => [],
    onSuccess: ({ value }) => pendingInvitations(value),
  });
  const userInvitationsError = AsyncResult.match(invitationsResult, {
    onInitial: () => null,
    onFailure: () => m.organization_invitations_load_error(),
    onSuccess: () => null,
  });
  const loadingUserInvitations = invitationsResult._tag === "Initial";
  const {
    canManageApiKeys,
    canUpdate: canUpdateOrganization,
    canManageSecurity,
    canSwitch: canSwitchOrganizations,
    canCreate: canCreateOrganization,
    canViewInvitations: canViewOrganizationInvitations,
  } = organizationCapabilities(
    activeOrganization,
    session?.user.id,
    Boolean(
      session?.session.impersonatedBy ||
      session?.session.impersonatedByOrganizationId,
    ),
    features,
  );

  const setDialog = (
    next:
      | OrganizationSwitcherDialog
      | null
      | ((
          current: OrganizationSwitcherDialog | null,
        ) => OrganizationSwitcherDialog | null),
  ) => {
    const nextDialog = Predicate.isFunction(next) ? next(dialog) : next;

    dialogState.send(
      OrganizationSwitcherMessage.DialogRequested({ dialog: nextDialog }),
    );
  };
  const openCreate = () => setDialog("create");

  if (!session) {
    return <>{renderUnauthenticated?.()}</>;
  }

  const active = activeOrganization;
  const activeName = active?.name;
  const activeLoading =
    activeOrganizationResult._tag === "Initial" ||
    activeOrganizationResult.waiting;
  const visibleOrganizations = filterOrganizations(
    organizations,
    allowedOrganizationIds,
  );
  const selectableOrganizations = canSwitchOrganizations
    ? visibleOrganizations.filter(
        (organization) => organization.id !== active?.id,
      )
    : [];
  const scrollOrganizationList = selectableOrganizations.length > 5;
  const hasOrganizationListItems =
    organizationsResult._tag === "Initial" ||
    Boolean(organizationsError) ||
    canSwitchOrganizations;

  const refreshAfterInvitationAction = async (previousActiveId?: string) => {
    notifyAuthChange();

    if (!canSwitchOrganizations && previousActiveId) {
      try {
        await Effect.runPromise(setActiveOrganization(previousActiveId));
        notifyAuthChange();
        onChange?.(
          organizations.find(
            (organization) => organization.id === previousActiveId,
          ) ?? null,
        );
      } catch {
        // The invitation action succeeded; keep the newly active organization.
      }
    }
  };

  const activeDisplay = organizationDisplay(active ?? null, m, baseUrl, locale);
  const activeSubtitle = organizationSwitcherSubtitle(
    active ?? null,
    activeDisplay.subtitle,
    m,
  );

  return (
    <OrganizationMessagesContext.Provider value={m}>
      {hideTrigger ? null : (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant={variant}
                size={size}
                data-auth-slot="organization-trigger"
                className={cn(
                  classes.trigger,
                  size === undefined && classes.defaultTriggerSize,
                  triggerBadge != null && "relative",
                  className,
                )}
              >
                {triggerBadge != null ? (
                  <span
                    data-auth-slot="trigger-badge"
                    className={cn(
                      classes.triggerBadge,
                      classNames?.trigger?.badge,
                    )}
                  >
                    {triggerBadge}
                  </span>
                ) : null}
                <AppBrand
                  appearance="trigger"
                  label={
                    activeName
                      ? activeDisplay.name
                      : activeLoading
                        ? m.organization_loading()
                        : m.organization_switcher_label()
                  }
                  subtitle={activeSubtitle}
                  icon={Building2}
                  variant="sidebar"
                  className={classes.brand.trigger}
                  {...(activeDisplay.image
                    ? { imageSrc: activeDisplay.image }
                    : {})}
                />
                <ChevronsUpDown
                  data-auth-slot="trigger-indicator"
                  className={cn(
                    classes.triggerIndicator,
                    classNames?.trigger?.indicator,
                  )}
                />
              </Button>
            }
          />
          <DropdownMenuContent
            className={cn(classes.menu, "rounded-lg")}
            side={side}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <AppBrand
                  appearance="menuHeader"
                  label={activeDisplay.name}
                  subtitle={activeSubtitle}
                  icon={Building2}
                  variant="sidebar"
                  className={classes.brand.header}
                  {...(activeDisplay.image
                    ? { imageSrc: activeDisplay.image }
                    : {})}
                />
              </DropdownMenuLabel>
              {active ? (
                <AssociatedProjectsNotice
                  baseUrl={baseUrl}
                  summary={m.organization_projects_summary()}
                  target={{ kind: "organization", organizationId: active.id }}
                  viewLabel={m.organization_projects_view()}
                />
              ) : null}
              {menuActions ? (
                <>
                  <DropdownMenuSeparator />
                  {menuActions}
                </>
              ) : null}
              {hasOrganizationListItems ? <DropdownMenuSeparator /> : null}
              {organizationsResult._tag === "Initial" ? (
                <DropdownMenuItem disabled>
                  {m.organization_loading()}
                </DropdownMenuItem>
              ) : null}
              {organizationsError ? (
                <DropdownMenuItem disabled>
                  {organizationsError}
                </DropdownMenuItem>
              ) : null}
              {canSwitchOrganizations && selectableOrganizations.length ? (
                <div
                  className={cn(
                    scrollOrganizationList &&
                      "max-h-64 overflow-y-auto overscroll-contain",
                  )}
                >
                  {selectableOrganizations.map((organization) => {
                    const display = organizationDisplay(
                      organization,
                      m,
                      baseUrl,
                      locale,
                    );

                    return (
                      <DropdownMenuItem
                        key={organization.id}
                        onClick={async () => {
                          try {
                            const result = await Effect.runPromise(
                              setActiveOrganization(organization.id),
                            );
                            if (!result) return;
                            notifyAuthChange();
                            onChange?.(organization);
                          } catch {
                            // Switching previously failed silently in this menu.
                          }
                        }}
                      >
                        <AppBrand
                          label={display.name}
                          subtitle={organizationSwitcherSubtitle(
                            organization,
                            display.subtitle,
                            m,
                          )}
                          icon={Building2}
                          className={classes.brand.item}
                          classNames={{ visual: classes.brand.itemVisual }}
                          {...(display.image
                            ? { imageSrc: display.image }
                            : {})}
                        />
                      </DropdownMenuItem>
                    );
                  })}
                </div>
              ) : canSwitchOrganizations &&
                organizationsResult._tag !== "Initial" ? (
                <DropdownMenuItem disabled>
                  {active
                    ? m.organization_switcher_no_other_organizations()
                    : m.organization_switcher_empty()}
                </DropdownMenuItem>
              ) : null}
              {canCreateOrganization || canViewOrganizationInvitations ? (
                <>
                  <DropdownMenuSeparator />
                  {canCreateOrganization ? (
                    <DropdownMenuItem onClick={openCreate}>
                      <Plus />
                      {m.organization_create_title()}
                    </DropdownMenuItem>
                  ) : null}
                  {canViewOrganizationInvitations ? (
                    <DropdownMenuItem
                      onClick={() => {
                        setDialog("invitations");
                      }}
                    >
                      <Mail />
                      <span className="flex flex-1 items-center justify-between gap-3">
                        {m.organization_user_invitations_title()}
                        {userInvitations.length ? (
                          <Badge
                            variant="secondary"
                            className="bg-secondary! text-secondary-foreground!"
                          >
                            {userInvitations.length}
                          </Badge>
                        ) : null}
                      </span>
                    </DropdownMenuItem>
                  ) : null}
                </>
              ) : null}
              {activeOrganization ? (
                <>
                  <DropdownMenuSeparator />
                  {(() => {
                    const organizationId = activeOrganization.id;

                    return (
                      <DropdownMenuItem
                        onClick={() => {
                          void navigator.clipboard.writeText(organizationId);
                        }}
                      >
                        <Copy />
                        {m.organization_copy_id()}
                      </DropdownMenuItem>
                    );
                  })()}
                  {canUpdateOrganization ? (
                    <DropdownMenuItem onClick={() => setDialog("manage")}>
                      <PencilIcon />
                      {m.organization_switcher_manage()}
                    </DropdownMenuItem>
                  ) : null}
                  {canManageSecurity ? (
                    <DropdownMenuItem onClick={() => setDialog("security")}>
                      <ShieldCheck />
                      {security.organization_security()}
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuItem onClick={() => setDialog("members")}>
                    <Users />
                    {m.organization_members_title()}
                  </DropdownMenuItem>
                  {canManageApiKeys ? (
                    <DropdownMenuItem onClick={() => setDialog("apiKeys")}>
                      <KeyRound />
                      {m.user_button_api_keys()}
                    </DropdownMenuItem>
                  ) : null}
                  {deletionControlsEnabled &&
                  canDeleteOrganization(activeOrganization, session.user.id) ? (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() =>
                        setDeletingOrganization({
                          id: activeOrganization.id,
                          name: activeOrganization.name,
                        })
                      }
                    >
                      <Trash2 />
                      {deletionLabels.organization_action_delete}
                    </DropdownMenuItem>
                  ) : null}
                </>
              ) : null}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {deletionControlsEnabled && deletingOrganization ? (
        <OrganizationDeletionDialog
          key={deletingOrganization.id}
          baseUrl={baseUrl}
          organization={deletingOrganization}
          onClose={() => setDeletingOrganization(null)}
          onDeleted={() => {
            setDeletingOrganization(null);
            setDialog(null);
            onChange?.(null);
          }}
        />
      ) : null}
      {((dialog === "create" && canCreateOrganization) ||
        (dialog === "manage" &&
          activeOrganization &&
          canUpdateOrganization)) && (
        <Dialog open onOpenChange={(open) => !open && setDialog(null)}>
          <ScrollableDialogContent size="2xl">
            <ScrollableDialogHeader>
              <DialogHeader>
                <DialogTitle className="text-2xl">
                  {dialog === "create"
                    ? m.organization_create_title()
                    : m.organization_switcher_manage()}
                </DialogTitle>
                <DialogDescription>
                  {dialog === "create"
                    ? m.organization_create_description()
                    : m.organization_edit_description()}
                </DialogDescription>
              </DialogHeader>
            </ScrollableDialogHeader>
            <ScrollableDialogBody>
              {dialog === "create" ? (
                <OrganizationCreateForm
                  onPendingChange={onProfilePendingChange}
                  baseUrl={baseUrl}
                  locale={locale}
                  messages={messages}
                  onSubmit={async (organization) => {
                    setDialog(null);
                    let activated = false;
                    try {
                      await Effect.runPromise(
                        setActiveOrganization(organization.id),
                      );
                      activated = true;
                    } catch {
                      // Creation succeeded even if activating the organization did not.
                    }
                    notifyAuthChange();
                    if (activated) {
                      onCreate?.(organization);
                      onChange?.(organization);
                    }
                  }}
                />
              ) : (
                activeOrganization && (
                  <OrganizationProfileForm
                    onPendingChange={onProfilePendingChange}
                    baseUrl={baseUrl}
                    locale={locale}
                    messages={messages}
                    organization={activeOrganization}
                  />
                )
              )}
            </ScrollableDialogBody>
          </ScrollableDialogContent>
        </Dialog>
      )}
      <Dialog
        open={
          dialog === "security" &&
          canManageSecurity &&
          Boolean(activeOrganization)
        }
        onOpenChange={(open) => {
          setDialog((current) =>
            open ? "security" : current === "security" ? null : current,
          );
        }}
      >
        {dialog === "security" && activeOrganization && canManageSecurity ? (
          <ScrollableDialogContent size="2xl">
            <ScrollableDialogHeader>
              <DialogHeader>
                <DialogTitle className="text-2xl">
                  {security.organization_security()}
                </DialogTitle>
                <DialogDescription>
                  {security.organization_security_description()}
                </DialogDescription>
              </DialogHeader>
            </ScrollableDialogHeader>
            <ScrollableDialogBody>
              <OrganizationSecuritySettings
                organizationId={activeOrganization.id}
                baseUrl={baseUrl}
                locale={locale}
                messages={messages}
              />
            </ScrollableDialogBody>
          </ScrollableDialogContent>
        ) : null}
      </Dialog>
      <Dialog
        open={dialog === "members"}
        onOpenChange={(open) => {
          setDialog((current) =>
            open ? "members" : current === "members" ? null : current,
          );
        }}
      >
        <ScrollableDialogContent size="4xl">
          {activeOrganization ? (
            <OrganizationMembersManager
              key={activeOrganization.id}
              baseUrl={baseUrl}
              locale={locale}
              messages={messages}
              canManageMembers={canUpdateOrganization}
              organization={activeOrganization}
              currentUserId={session.user.id}
              active={dialog === "members"}
              onLeft={() => {
                setDialog(null);
                onChange?.(null);
              }}
            />
          ) : null}
        </ScrollableDialogContent>
      </Dialog>
      <Dialog
        open={dialog === "apiKeys" && canManageApiKeys}
        onOpenChange={(open) => {
          setDialog((current) =>
            open ? "apiKeys" : current === "apiKeys" ? null : current,
          );
        }}
      >
        <ScrollableDialogContent size="4xl">
          {activeOrganization && canManageApiKeys && dialog === "apiKeys" ? (
            <ApiKeyManagementPanel
              inDialog
              scope="organization"
              ownerId={activeOrganization.id}
              baseUrl={baseUrl}
              locale={locale}
              messages={messages}
              organizationName={activeOrganization.name}
              organizationSlug={activeOrganization.slug}
              permissionLabels={auth?.accessLabels ?? undefined}
              permissions={
                apiKeyPermissions ??
                auth?.access?.apiKeyPermissions.organization ??
                {}
              }
            />
          ) : null}
        </ScrollableDialogContent>
      </Dialog>
      <Dialog
        open={dialog === "invitations" && canViewOrganizationInvitations}
        onOpenChange={(open) => {
          setDialog((current) =>
            open ? "invitations" : current === "invitations" ? null : current,
          );
        }}
      >
        <ScrollableDialogContent size="4xl">
          <ScrollableDialogHeader>
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {m.organization_user_invitations_title()}
              </DialogTitle>
              <DialogDescription>
                {m.organization_user_invitations_description()}
              </DialogDescription>
            </DialogHeader>
          </ScrollableDialogHeader>
          <ScrollableDialogBody>
            <UserInvitationsManager
              baseUrl={baseUrl}
              invitations={userInvitations}
              loading={loadingUserInvitations}
              error={userInvitationsError}
              {...(activeOrganization
                ? { activeOrganizationId: activeOrganization.id }
                : {})}
              onActionComplete={refreshAfterInvitationAction}
            />
          </ScrollableDialogBody>
        </ScrollableDialogContent>
      </Dialog>
    </OrganizationMessagesContext.Provider>
  );
};

const OrganizationDeletionDialog = ({
  baseUrl,
  organization,
  onClose,
  onDeleted,
}: {
  baseUrl: string | undefined;
  organization: { id: string; name: string };
  onClose: () => void;
  onDeleted: () => void;
}) => {
  const auth = useAuth();
  const labels = adminOrganizationsMessages(auth?.locale ?? "en");
  const m = useOrganizationMessages();
  const { model, send } = React.useView(
    DialogModel,
    {},
    {
      onEmit: (event) => {
        if (event._tag === "Changed") onDeleted();
      },
    },
  );
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !model.pending) onClose();
      }}
    >
      <AlertDialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {labels.organization_delete_title}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {labels.organization_delete_description.replace(
              "{name}",
              organization.name,
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AssociatedProjectsNotice
          baseUrl={baseUrl}
          target={{ kind: "organization", organizationId: organization.id }}
          expanded
          summary={m.organization_projects_summary()}
          viewLabel={m.organization_projects_view()}
        />
        {model.result?.issue ? (
          <p role="alert">{labels.organization_delete_error}</p>
        ) : null}
        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={model.pending}
            onClick={onClose}
          >
            {labels.organization_delete_cancel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={model.pending}
            onClick={() =>
              send(
                OrganizationSwitcherMessage.ActionRequested({
                  baseUrl,
                  action: OrganizationAction.Delete({
                    organizationId: organization.id,
                  }),
                }),
              )
            }
          >
            {labels.organization_delete_confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

function UserInvitationsManager({
  baseUrl,
  invitations,
  loading,
  error,
  activeOrganizationId,
  onActionComplete,
}: {
  baseUrl?: string | undefined;
  invitations: UserInvitationSummary[];
  loading: boolean;
  error: string | null;
  activeOrganizationId?: string;
  onActionComplete: (previousActiveId?: string) => Promise<void>;
}) {
  const m = useOrganizationMessages();
  const [actingInvitationId, setActingInvitationId] = useState<string | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const invitationNow = useInvitationExpirationClock(invitations);
  const acceptInvitation = async (invitation: UserInvitationSummary) => {
    if (isInvitationExpired(invitation)) return;

    setActingInvitationId(invitation.id);
    setActionError(null);

    try {
      await Effect.runPromise(
        authHttpClient(baseUrl).pipe(
          Effect.flatMap((client) =>
            client.auth.organizationAcceptInvitation({
              payload: { invitationId: invitation.id },
            }),
          ),
        ),
      );
      await onActionComplete(activeOrganizationId);
    } catch (cause) {
      setActionError(
        organizationFailureMessage(
          cause,
          m.organization_invitation_accept_error(),
        ),
      );
    } finally {
      setActingInvitationId(null);
    }
  };

  const rejectInvitation = async (invitation: UserInvitationSummary) => {
    setActingInvitationId(invitation.id);
    setActionError(null);

    try {
      await Effect.runPromise(
        authHttpClient(baseUrl).pipe(
          Effect.flatMap((client) =>
            client.auth.organizationRejectInvitation({
              payload: { invitationId: invitation.id },
            }),
          ),
        ),
      );
      await onActionComplete(activeOrganizationId);
    } catch (cause) {
      setActionError(
        organizationFailureMessage(
          cause,
          m.organization_invitation_reject_error(),
        ),
      );
    } finally {
      setActingInvitationId(null);
    }
  };

  return (
    <section className="flex min-w-0 flex-col gap-4">
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      {actionError ? (
        <p className="text-destructive text-sm">{actionError}</p>
      ) : null}
      <div className="-m-1 min-w-0 overflow-x-auto p-1">
        <DataTable
          columnDefs={userInvitationColumns({
            baseUrl,
            m,
            now: invitationNow,
          })}
          rowData={invitations}
          features={{
            export: { baseName: "organization-invitations" },
            gallery: false,
            rowActions: {
              items: userInvitationRowActions({
                m,
                actingInvitationId,
                now: invitationNow,
                onAccept: acceptInvitation,
                onReject: rejectInvitation,
              }),
            },
          }}
          status={{
            empty: loading
              ? m.user_loading()
              : m.organization_user_invitations_empty(),
            loading,
          }}
        />
      </div>
    </section>
  );
}

const userInvitationColumns = ({
  baseUrl,
  m,
  now,
}: {
  baseUrl?: string | undefined;
  m: ReturnType<typeof organizationMessageFns>;
  now: number;
}): DataTableColDef<UserInvitationSummary>[] => [
  {
    field: "organizationName",
    headerName: m.organization_invitation_organization(),
    cellRenderer: ({ data }) => (
      <InvitationOrganizationBrand baseUrl={baseUrl} invitation={data} />
    ),
  },
  {
    field: "role",
    headerName: m.organization_member_role(),
    cellRenderer: ({ data }) => (
      <Badge variant="secondary">{organizationRoleLabel(data.role, m)}</Badge>
    ),
  },
  {
    field: "status",
    headerName: m.organization_invitation_status(),
    cellRenderer: ({ data }) => (
      <Badge
        variant={isInvitationExpired(data, now) ? "destructive" : "default"}
      >
        {invitationStatusLabel(invitationDisplayStatus(data, now), m)}
      </Badge>
    ),
  },
  {
    field: "expiresAt",
    headerName: m.organization_invitation_expires(),
    cellRenderer: ({ data }) => (
      <span className="text-muted-foreground text-sm">
        {formatOrganizationDate(data.expiresAt)}
      </span>
    ),
  },
];

function InvitationOrganizationBrand({
  baseUrl,
  invitation,
}: {
  baseUrl?: string | undefined;
  invitation: UserInvitationSummary;
}) {
  const locale = useAuth()?.locale ?? currentOrganizationLocale();
  return (
    <ScopedInvitationOrganizationBrand
      key={JSON.stringify([baseUrl, invitation.organizationId, locale])}
      baseUrl={baseUrl}
      invitation={invitation}
      locale={locale}
    />
  );
}

const ScopedInvitationOrganizationBrand = ({
  baseUrl,
  invitation,
  locale,
}: {
  baseUrl?: string | undefined;
  invitation: UserInvitationSummary;
  locale: OrganizationLocale;
}) => {
  const { queries } = React.useView(InvitationProfileModel, {
    baseUrl,
    organizationId: invitation.organizationId,
    locale,
  });
  const profile = AsyncResult.getOrElse(queries?.profile ?? AsyncResult.initial(), () => null);
  const image = assetUrl(profile?.image ?? null, baseUrl);

  return (
    <AppBrand
      label={
        profile?.displayName ??
        invitation.organizationName ??
        invitation.organizationId
      }
      subtitle={invitation.organizationId}
      icon={Building2}
      className="min-w-48"
      {...(image ? { imageSrc: image } : {})}
    />
  );
};

const userInvitationRowActions = ({
  m,
  actingInvitationId,
  now,
  onAccept,
  onReject,
}: {
  m: ReturnType<typeof organizationMessageFns>;
  actingInvitationId: string | null;
  now: number;
  onAccept: (invitation: UserInvitationSummary) => void;
  onReject: (invitation: UserInvitationSummary) => void;
}) => [
  {
    name: m.organization_invitation_accept(),
    icon: <Check />,
    visible: (invitation: UserInvitationSummary) =>
      actingInvitationId !== invitation.id &&
      !isInvitationExpired(invitation, now),
    onClick: onAccept,
  },
  {
    name: m.organization_invitation_reject(),
    icon: <X />,
    variant: "destructive" as const,
    visible: (invitation: UserInvitationSummary) =>
      actingInvitationId !== invitation.id,
    onClick: onReject,
  },
];

function OrganizationMembersManager({
  baseUrl,
  locale,
  messages,
  canManageMembers,
  organization,
  currentUserId,
  active,
  onLeft,
}: {
  baseUrl?: string | undefined;
  locale: string;
  messages?: OrganizationSwitcherMessages | undefined;
  canManageMembers: boolean;
  organization: OrganizationSummary;
  currentUserId: string;
  active: boolean;
  onLeft: () => void;
}) {
  const m = useOrganizationMessages();
  const hasOpened = useOpenedOnce(active);
  const [inviting, setInviting] = useState(false);
  const [editingMember, setEditingMember] =
    useState<OrganizationMemberRow | null>(null);
  const { model, send } = React.useView(
    DialogModel,
    { baseUrl },
    {
      onEmit: (event) => {
        if (event._tag === "Changed" && event.organization === null) onLeft();
      },
    },
  );
  const canInviteMembers = canManageMembers;
  const action = (value: typeof OrganizationAction.Type) =>
    send(
      OrganizationSwitcherMessage.ActionRequested({ baseUrl, action: value }),
    );
  const result = model.result;
  const error = !result?.issue
    ? null
    : result.kind === "Cancel"
      ? m.organization_invitation_cancel_error()
      : result.kind === "Leave"
        ? m.organization_member_leave_error()
        : result.kind === "RemoveMember"
          ? m.organization_member_remove_error()
          : null;

  if (editingMember && canManageMembers) {
    return (
      <>
        <ScrollableDialogHeader>
          <DialogHeader>
            <DialogTitle className="text-2xl">
              {m.organization_member_role_edit()}
            </DialogTitle>
            <DialogDescription>
              {m.organization_member_role_description({
                name: editingMember.user.name,
              })}
            </DialogDescription>
          </DialogHeader>
        </ScrollableDialogHeader>
        <ScrollableDialogBody>
          <Button
            className="mb-4"
            type="button"
            variant="secondary"
            onClick={() => setEditingMember(null)}
          >
            <ArrowLeft />
            {m.organization_back()}
          </Button>
          <OrganizationMemberRolesForm
            baseUrl={baseUrl}
            organizationId={organization.id}
            memberId={editingMember.id}
            role={editingMember.role}
            locale={locale}
            messages={messages}
            onSubmit={() => setEditingMember(null)}
          />
        </ScrollableDialogBody>
      </>
    );
  }

  return (
    <>
      <ScrollableDialogHeader>
        <DialogHeader className="sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            <DialogTitle className="text-2xl">
              {inviting
                ? m.organization_invite_member_title()
                : m.organization_members_title()}
            </DialogTitle>
            <DialogDescription>
              {inviting
                ? m.organization_invite_member_description()
                : m.organization_members_dialog_description({
                    name: organization.name,
                  })}
            </DialogDescription>
          </div>
          {inviting ? (
            <Button
              className="mt-2 w-fit sm:mt-0"
              onClick={() => setInviting(false)}
              type="button"
              variant="secondary"
            >
              <ArrowLeft />
              {m.organization_back()}
            </Button>
          ) : canInviteMembers ? (
            <Button
              className="mt-2 w-fit sm:mt-0"
              onClick={() => setInviting(true)}
              type="button"
            >
              <UserPlus />
              {m.organization_invite_member_title()}
            </Button>
          ) : null}
        </DialogHeader>
      </ScrollableDialogHeader>
      <ScrollableDialogBody className="flex min-w-0 flex-col gap-5">
        {inviting ? (
          <OrganizationMemberInviteForm
            organizationId={organization.id}
            baseUrl={baseUrl}
            locale={locale}
            messages={messages}
            onSubmit={() => setInviting(false)}
          />
        ) : null}
        {!inviting && error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
        {!inviting && hasOpened ? (
          <>
            <OrganizationMembersTable
              organizationId={organization.id}
              organizationSlug={organization.slug}
              baseUrl={baseUrl}
              locale={locale}
              messages={messages}
              currentUserId={currentUserId}
              canManageMembers={canManageMembers}
              pending={model.pending}
              onEditRoles={canManageMembers ? setEditingMember : undefined}
              onLeave={() =>
                action(
                  OrganizationAction.Leave({ organizationId: organization.id }),
                )
              }
              onRemove={(member) =>
                action(
                  OrganizationAction.RemoveMember({
                    organizationId: organization.id,
                    memberId: member.id,
                  }),
                )
              }
            />
            <OrganizationInvitationsTable
              organizationId={organization.id}
              organizationSlug={organization.slug}
              baseUrl={baseUrl}
              locale={locale}
              canManageMembers={canManageMembers}
              messages={messages}
              pending={model.pending}
              onCancelInvitation={(invitation) => {
                if (
                  canManageMembers &&
                  invitation.organizationId === organization.id
                )
                  action(
                    OrganizationAction.Cancel({
                      organizationId: organization.id,
                      invitationId: invitation.id,
                    }),
                  );
              }}
            />
          </>
        ) : null}
      </ScrollableDialogBody>
    </>
  );
}
