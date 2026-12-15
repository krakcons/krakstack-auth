import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Predicate } from "effect";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { Component } from "effect/ui";
import { AsyncResult } from "effect/reactivity";
import {
  Building2,
  KeyRound,
  LogOutIcon,
  ShieldCheck,
  StopCircle,
  Trash2,
  UserCircleIcon,
  Users,
  UserIcon,
} from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { notifyAuthChange } from "../auth-provider/events.js";
import { useAuth, useSession } from "../auth-provider/react.js";
import { ApiKeyManagementPanel } from "../api-key-management/react.js";
import { cn } from "../utils.js";
import {
  AuthUIStylesContext,
  AppBrand,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  type AuthUIClassNames,
} from "../appearance.js";
import {
  AdminOrganizationsTable,
  type AdminOrganizationsTableReactProps,
} from "../admin-organizations/react.js";
import {
  AdminUsersTable,
  type AdminUsersTableReactProps,
} from "../admin-users/react.js";
import {
  ScrollableDialogBody,
  ScrollableDialogContent,
  ScrollableDialogHeader,
} from "../scrollable-dialog.js";
import { AssociatedProjectsNotice } from "../associated-projects-notice/react.js";
import { AccountDeletionDialog } from "../account-deletion.js";
import { UserProfileFormFields } from "../user-profile-form/react.js";
import { UserSecuritySettingsFields } from "../user-security-settings/react.js";
import {
  userButtonMessages,
  userButtonMessageFns,
  resolveUserButtonLocale,
} from "./messages.js";
import {
  userButtonOptions,
  userButtonBehaviours,
  userButtonActionLayers,
  UserButtonMessage,
  getUserButtonDialog,
  userButtonCapabilities,
  userButtonMenuGroups,
  userButtonIdentity,
  isUserButtonDialog,
  userButtonActionLabels,
} from "./index.js";
import { userButtonClasses as classes } from "./classes.js";
import {
  type UserButtonDialog,
  type UserButtonProps as SharedUserButtonProps,
} from "./schema.js";

export type { UserButtonMessages } from "./messages.js";
export type { UserButtonDialog } from "./schema.js";
export type { AuthUIClassNames } from "../appearance.js";

export type UserButtonAdminTable = {
  id: string;
  menuLabel: string;
  title: string;
  description?: string;
  content: ReactNode;
};

export type UserButtonProps = SharedUserButtonProps & {
  classNames?: AuthUIClassNames;
  triggerBadge?: ReactNode;
  renderUnauthenticated?: () => ReactNode;
  menuActions?: ReactNode;
  adminUsers?: SharedUserButtonProps["adminUsers"] &
    Pick<AdminUsersTableReactProps, "classNames">;
  adminOrganizations?: SharedUserButtonProps["adminOrganizations"] &
    Pick<AdminOrganizationsTableReactProps, "classNames">;
  adminTables?: readonly UserButtonAdminTable[];
  onDialogChange?: (dialog: UserButtonDialog | null) => void;
};

const getLocale = () =>
  resolveUserButtonLocale(
    globalThis.document?.documentElement.lang || globalThis.navigator?.language,
  );

export const UserButton = (props: UserButtonProps) => (
  <AuthUIStylesContext.Provider value={props.classNames}>
    <UserButtonContent {...props} />
  </AuthUIStylesContext.Provider>
);

const UserButtonModel = React.component(userButtonOptions)
  .make(userButtonBehaviours)
  .pipe(Component.provide(userButtonActionLayers));

const UserButtonContent = ({
  className,
  classNames,
  variant = "outline",
  size = "icon",
  triggerBadge,
  baseUrl,
  signOutRedirect = "/",
  side = "bottom",
  defaultDialog = null,
  hideTrigger = false,
  renderUnauthenticated,
  menuActions,
  adminUsers,
  adminOrganizations,
  adminTables,
  apiKeyPermissions,
  messages,
  locale,
  dialog: controlledDialog,
  onDialogChange,
}: UserButtonProps) => {
  const auth = useAuth();
  const resolvedBaseUrl = baseUrl ?? auth?.baseUrl;

  const resolvedLocale = resolveUserButtonLocale(
    locale ?? auth?.locale ?? getLocale(),
  );
  const labels = userButtonMessages(messages, resolvedLocale);
  const m = userButtonMessageFns(labels);
  const projectConfig = auth?.projectConfig ?? null;
  const navigate = useNavigate();
  const currentSiteHref = useRouterState({
    select: (state) => `${import.meta.env.VITE_SITE_URL}${state.location.href}`,
  });
  const sessionResult = useSession(resolvedBaseUrl);
  const session = AsyncResult.match(sessionResult, {
    onInitial: () => null,
    onFailure: () => null,
    onSuccess: ({ value }) => value,
  });
  const isPending = sessionResult.waiting;
  const { model, send } = React.useView(
    UserButtonModel,
    {
      baseUrl: resolvedBaseUrl,
      dialog: controlledDialog,
      defaultDialog,
      signOutRedirect,
    },
    {
      onEmit: (event) => {
        switch (event._tag) {
          case "DialogChanged":
            onDialogChange?.(event.dialog);
            break;
          case "SignedOut": {
            const href = event.href.startsWith("http")
              ? event.href
              : `${import.meta.env.VITE_SITE_URL}${event.href.startsWith("/") ? event.href : `/${event.href}`}`;
            void navigate({ href });
            break;
          }
          case "ImpersonationStopped":
            void navigate({ href: currentSiteHref, reloadDocument: true });
            break;
        }
      },
    },
  );
  const settingsDialog = getUserButtonDialog(
    { dialog: controlledDialog },
    model.dialog,
  );
  const [activeAdminTableId, setActiveAdminTableId] = useState<string | null>(
    null,
  );
  const activeAdminTable = adminTables?.find(
    ({ id }) => id === activeAdminTableId,
  );
  const onProfilePendingChange = useCallback(
    (pending: boolean) => send(UserButtonMessage.ProfilePendingChanged({ pending })),
    [send],
  );
  const authActionError =
    model.failedAction === "signOut"
      ? m.user_button_logout_error()
      : model.failedAction === "stopImpersonating"
        ? m.user_button_stop_impersonating_error()
        : null;

  const setSettingsDialog = (
    next:
      | UserButtonDialog
      | null
      | ((current: UserButtonDialog | null) => UserButtonDialog | null),
  ) => {
    setActiveAdminTableId(null);
    const nextDialog = Predicate.isFunction(next) ? next(settingsDialog) : next;

    send(UserButtonMessage.DialogRequested({ dialog: nextDialog }));
  };

  if (!session) {
    return <>{renderUnauthenticated?.()}</>;
  }

  const { displayName, displayEmail, displayImage } = userButtonIdentity(
    session.user,
    resolvedBaseUrl,
  );
  const access = userButtonCapabilities(session);
  const {
    isImpersonating,
    canManageUserSettings,
    canUseAdminSettings,
    canDelete,
  } = access;
  const groups = userButtonMenuGroups(access);

  const icons = {
    account: UserCircleIcon,
    security: ShieldCheck,
    apiKeys: KeyRound,
    deleteAccount: Trash2,
    adminUsers: Users,
    adminOrganizations: Building2,
    stopImpersonating: StopCircle,
    signOut: LogOutIcon,
  };

  return (
    <>
      {hideTrigger ? null : (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant={variant}
                size={size}
                data-auth-slot="user-trigger"
                className={cn(
                  triggerBadge != null ? "relative" : "overflow-hidden",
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
                <span
                  data-auth-slot="trigger-visual"
                  className={cn(
                    classes.triggerVisual,
                    classNames?.trigger?.visual,
                  )}
                >
                  {displayImage ? (
                    <img
                      src={displayImage}
                      alt={displayName || displayEmail}
                      data-auth-slot="trigger-image"
                      className={cn(
                        classes.triggerImage,
                        classNames?.trigger?.image,
                      )}
                    />
                  ) : (
                    <UserIcon
                      data-auth-slot="trigger-icon"
                      className={cn("size-4.5", classNames?.trigger?.icon)}
                    />
                  )}
                </span>
                <span className="sr-only">{m.user_button_aria_label()}</span>
              </Button>
            }
          />
          <DropdownMenuContent
            className={classes.menu}
            side={side}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              {isImpersonating ? (
                <div className="px-1 py-0.5">
                  <Badge variant="secondary" className="text-xs font-normal">
                    {m.user_button_impersonating()}
                  </Badge>
                </div>
              ) : null}
              <DropdownMenuLabel className="p-0 font-normal">
                <AppBrand
                  appearance="menuHeader"
                  label={displayName || displayEmail}
                  subtitle={
                    displayName ? displayEmail : m.user_button_account()
                  }
                  icon={UserIcon}
                  className={classes.menuBrand}
                  {...(displayImage ? { imageSrc: displayImage } : {})}
                />
              </DropdownMenuLabel>
              <AssociatedProjectsNotice
                baseUrl={resolvedBaseUrl}
                target={{ kind: "account", userId: session.user.id }}
                summary={m.user_form_projects_summary()}
                viewLabel={m.user_form_projects_view()}
              />
              {menuActions ? (
                <>
                  <DropdownMenuSeparator />
                  {menuActions}
                </>
              ) : null}
              <DropdownMenuSeparator />
              {groups.map((group, index) => (
                <DropdownMenuGroup key={group[0]}>
                  {index > 0 && group[0] !== "deleteAccount" && (
                    <DropdownMenuSeparator />
                  )}
                  {group.map((action) => {
                    const Icon = icons[action];
                    return (
                      <DropdownMenuItem
                        key={action}
                        variant={
                          action === "deleteAccount" ? "destructive" : undefined
                        }
                        disabled={
                          action === "account"
                            ? isPending
                            : !isUserButtonDialog(action) &&
                              model.pendingAction !== undefined
                        }
                        onClick={() =>
                          isUserButtonDialog(action)
                            ? setSettingsDialog(action)
                            : send(
                                UserButtonMessage.ActionRequested({
                                  action,
                                  baseUrl: resolvedBaseUrl,
                                }),
                              )
                        }
                      >
                        <Icon aria-hidden="true" />
                        {(action === "adminUsers"
                          ? adminUsers?.menuLabel
                          : action === "adminOrganizations"
                            ? adminOrganizations?.menuLabel
                            : undefined) ?? m[userButtonActionLabels[action]]()}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuGroup>
              ))}
              {canUseAdminSettings && adminTables && adminTables.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    {adminTables.map(({ id, menuLabel }) => (
                      <DropdownMenuItem
                        key={id}
                        onClick={() => {
                          setSettingsDialog(null);
                          setActiveAdminTableId(id);
                        }}
                      >
                        {menuLabel}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </>
              )}
              {authActionError ? (
                <DropdownMenuLabel className={classes.actionError}>
                  {authActionError}
                </DropdownMenuLabel>
              ) : null}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {canDelete && settingsDialog === "deleteAccount" ? (
        <AccountDeletionDialog
          baseUrl={resolvedBaseUrl}
          userId={session.user.id}
          onClose={() => setSettingsDialog(null)}
          onDeleted={() => {
            notifyAuthChange();
            void navigate({ href: signOutRedirect });
          }}
          labels={{
            title: m.user_delete_title(),
            description: m.user_delete_description(),
            projects: m.user_delete_projects(),
            organizations: m.user_delete_organizations(),
            retention: m.user_delete_retention(),
            missing: m.user_delete_missing(),
            owner: m.user_delete_owner(),
            admin: m.user_delete_admin(),
            confirm: m.user_delete_confirm(),
            password: m.user_delete_password(),
            error: m.user_delete_error(),
            loadError: m.user_delete_load_error(),
            cancel: m.user_account_cancel(),
            submit: m.user_delete_title(),
            done: m.user_delete_done(),
            complete: m.user_delete_complete(),
          }}
        />
      ) : null}
      {canManageUserSettings && settingsDialog === "account" && (
        <Dialog open onOpenChange={(open) => !open && setSettingsDialog(null)}>
          <ScrollableDialogContent size="3xl">
            <ScrollableDialogHeader>
              <DialogHeader>
                <DialogTitle className="text-2xl">
                  {m.user_form_title()}
                </DialogTitle>
                <DialogDescription>
                  {m.user_form_description()}
                </DialogDescription>
              </DialogHeader>
            </ScrollableDialogHeader>
            <ScrollableDialogBody padding="form">
              <UserProfileFormFields
                onPendingChange={onProfilePendingChange}
                key={session.user.id}
                baseUrl={resolvedBaseUrl}
                locale={resolvedLocale}
                messages={messages}
                email={displayEmail}
                name={displayName}
                image={displayImage}
                metadata={session.user.metadata}
                onSubmit={() => setSettingsDialog(null)}
              />
            </ScrollableDialogBody>
          </ScrollableDialogContent>
        </Dialog>
      )}
      {canManageUserSettings && settingsDialog === "security" && (
        <Dialog open onOpenChange={(open) => !open && setSettingsDialog(null)}>
          <ScrollableDialogContent size="3xl">
            <ScrollableDialogHeader>
              <DialogHeader>
                <DialogTitle className="text-2xl">
                  {m.user_security_title()}
                </DialogTitle>
                <DialogDescription>
                  {m.user_security_description()}
                </DialogDescription>
              </DialogHeader>
            </ScrollableDialogHeader>
            <ScrollableDialogBody>
              <UserSecuritySettingsFields
                key={session.user.id}
                baseUrl={resolvedBaseUrl}
                locale={resolvedLocale}
                messages={messages}
                userId={session.user.id}
                email={displayEmail}
                googleEnabled={projectConfig?.authOptions.google ?? true}
                twoFactorEnabled={session.user.twoFactorEnabled ?? false}
              />
            </ScrollableDialogBody>
          </ScrollableDialogContent>
        </Dialog>
      )}
      <Dialog
        open={canManageUserSettings && settingsDialog === "apiKeys"}
        onOpenChange={(open) => {
          setSettingsDialog((current) =>
            open ? "apiKeys" : current === "apiKeys" ? null : current,
          );
        }}
      >
        <ScrollableDialogContent size="4xl">
          {canManageUserSettings && settingsDialog === "apiKeys" && (
            <ApiKeyManagementPanel
              inDialog
              scope="user"
              ownerId={session.user.id}
              baseUrl={resolvedBaseUrl}
              locale={resolvedLocale}
              messages={messages}
              permissionLabels={auth?.accessLabels ?? undefined}
              permissions={
                apiKeyPermissions ?? auth?.access?.apiKeyPermissions.user ?? {}
              }
            />
          )}
        </ScrollableDialogContent>
      </Dialog>
      {canUseAdminSettings ? (
        <>
          <Dialog
            open={settingsDialog === "adminUsers"}
            onOpenChange={(open) => {
              setSettingsDialog((current) =>
                open ? "adminUsers" : current === "adminUsers" ? null : current,
              );
            }}
          >
            <ScrollableDialogContent size="6xl">
              <ScrollableDialogHeader>
                <DialogHeader>
                  <DialogTitle className="text-2xl">
                    {adminUsers?.title ?? m.user_button_admin_users()}
                  </DialogTitle>
                  <DialogDescription>
                    {adminUsers?.description ??
                      m.user_button_admin_users_description()}
                  </DialogDescription>
                </DialogHeader>
              </ScrollableDialogHeader>
              <ScrollableDialogBody>
                <AdminUsersTable locale={resolvedLocale} {...adminUsers} />
              </ScrollableDialogBody>
            </ScrollableDialogContent>
          </Dialog>
          <Dialog
            open={settingsDialog === "adminOrganizations"}
            onOpenChange={(open) => {
              setSettingsDialog((current) =>
                open
                  ? "adminOrganizations"
                  : current === "adminOrganizations"
                    ? null
                    : current,
              );
            }}
          >
            <ScrollableDialogContent size="6xl">
              <ScrollableDialogHeader>
                <DialogHeader>
                  <DialogTitle className="text-2xl">
                    {adminOrganizations?.title ?? m.user_button_admin_organizations()}
                  </DialogTitle>
                  <DialogDescription>
                    {adminOrganizations?.description ??
                      m.user_button_admin_organizations_description()}
                  </DialogDescription>
                </DialogHeader>
              </ScrollableDialogHeader>
              <ScrollableDialogBody>
                <AdminOrganizationsTable {...adminOrganizations} />
              </ScrollableDialogBody>
            </ScrollableDialogContent>
          </Dialog>
          {activeAdminTable && settingsDialog === null && (
            <Dialog
              key={activeAdminTable.id}
              open
              onOpenChange={(open) => {
                if (!open) setActiveAdminTableId(null);
              }}
            >
              <ScrollableDialogContent size="6xl">
                <ScrollableDialogHeader>
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {activeAdminTable.title}
                    </DialogTitle>
                    <DialogDescription>
                      {activeAdminTable.description ?? activeAdminTable.menuLabel}
                    </DialogDescription>
                  </DialogHeader>
                </ScrollableDialogHeader>
                <ScrollableDialogBody>{activeAdminTable.content}</ScrollableDialogBody>
              </ScrollableDialogContent>
            </Dialog>
          )}
        </>
      ) : null}
    </>
  );
};
