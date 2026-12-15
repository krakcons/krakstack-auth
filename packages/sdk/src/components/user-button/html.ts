import { AppBrand } from "@krak-stack/registry/app-brand/html";
import { AssociatedProjectsNotice } from "../associated-projects-notice/html.js";
import { accountDeletionLayers } from "../account-deletion/index.js";
import { associatedProjectsNoticeLayers } from "../associated-projects-notice/index.js";
import { Button } from "@/components/effectcn/button";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import {
  Building2,
  KeyRound,
  LogOut,
  ShieldCheck,
  StopCircle,
  Trash2,
  User,
  UserCircle,
  Users,
} from "@krak-stack/registry/lucide-effect";
import { Redacted } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { Menu } from "effect/ui/kit";
import {
  MenuItem,
  MenuPopup,
  MenuPositioner,
  MenuSeparator,
} from "@/components/effectcn/menu";
import { AdminOrganizationsTable } from "../admin-organizations/html.js";
import { adminOrganizationsLayers } from "../admin-organizations/index.js";
import { AdminUsersTable } from "../admin-users/html.js";
import { ApiKeyManagementPanelLive } from "../api-key-management/html.js";
import {
  AuthProviderState,
  GetAuthSession,
  type AuthProviderSharedState,
} from "../auth-provider/index.js";
import { cn } from "../utils.js";
import { userButtonClasses as classes } from "./classes.js";
import {
  userButtonActionLayers,
  UserButtonMessage,
  getUserButtonDialog,
  isUserButtonAction,
  isUserButtonDialog,
  userButtonActionLabels,
  userButtonBehaviours,
  userButtonCapabilities,
  userButtonIdentity,
  userButtonMenuGroups,
  userButtonOptions,
} from "./index.js";
import {
  resolveUserButtonLocale,
  userButtonMessageFns,
  userButtonMessages,
} from "./messages.js";
import {
  DeleteUserButtonAccount,
  GetUserButtonDeletionPlan,
  UserDeletionPanel,
} from "./deletion.html.js";
import { SaveUserButtonProfile } from "../user-profile-form/index.js";
import { UserProfileFormFields } from "../user-profile-form/html.js";
import {
  GetUserButtonAccounts,
  RunUserButtonSecurity,
} from "../user-security-settings/index.js";
import { UserSecuritySettingsFields } from "../user-security-settings/html.js";
import { userPanel } from "./panel.html.js";
import type { UserButtonProps } from "./schema.js";

export type { UserButtonProps, UserButtonDialog } from "./schema.js";
export {
  GetUserButtonProjects,
  RunUserButtonAction,
  UserButtonEvent,
} from "./index.js";
export {
  DeleteUserButtonAccount,
  GetUserButtonDeletionPlan,
  SaveUserButtonProfile,
  GetUserButtonAccounts,
  RunUserButtonSecurity,
};

const matchingProvider = (
  props: UserButtonProps,
  auth?: AuthProviderSharedState,
) =>
  auth &&
  auth.enabled !== false &&
  auth.loadSession !== false &&
  (props.baseUrl === undefined || props.baseUrl === auth.baseUrl)
    ? auth
    : undefined;
const readSession = (result: AuthProviderSharedState["session"]) =>
  AsyncResult.getOrElse(AsyncResult.map(result, Redacted.value), () => null);

const icons = {
  account: UserCircle,
  security: ShieldCheck,
  apiKeys: KeyRound,
  deleteAccount: Trash2,
  adminUsers: Users,
  adminOrganizations: Building2,
  stopImpersonating: StopCircle,
  signOut: LogOut,
};
const UserMenuTrigger = Html.ref("UserMenuTrigger", "button");

export const UserButton = Html.component({
  ...userButtonOptions,
  slots: ["unauthenticated", "triggerBadge", "menuActions"],
  reads: {
    auth: { owner: AuthProviderState, optional: true },
    localeConfig: krakstackLocaleRead,
  },
  queries: {
    session: {
      query: GetAuthSession,
      args: ({ props, reads }) =>
        globalThis.window && !matchingProvider(props, reads.auth)
          ? { baseUrl: props.baseUrl ?? reads.auth?.baseUrl }
          : undefined,
      onChange: () => UserButtonMessage.DataChanged(),
      restore: false,
      dropPrevious: true,
    },
  },
}).make({
  ...userButtonBehaviours,
  update: ($, message) => {
    const step = userButtonBehaviours.update($, message);
    return message._tag === "DialogRequested" &&
      message.dialog === null &&
      !$.props.hideTrigger &&
      "run" in step
      ? step.run(
          HtmlCommand.focus(UserMenuTrigger, () =>
            UserButtonMessage.DataChanged(),
          ),
        )
      : step;
  },
  view: (h, model) => {
    const provider = matchingProvider(h.props, h.reads.auth);
    const sessionResult = provider?.session ?? h.queries.session;
    const session = readSession(sessionResult);
    if (!session) return h.slots.unauthenticated;
    const baseUrl = h.props.baseUrl ?? h.reads.auth?.baseUrl;
    const locale = resolveUserButtonLocale(
      h.props.locale ?? h.reads.localeConfig?.locale ?? h.reads.auth?.locale,
    );
    const m = userButtonMessageFns(
      userButtonMessages(h.props.messages, locale),
    );
    const { displayName, displayEmail, displayImage } = userButtonIdentity(
      session.user,
      baseUrl,
    );
    const access = userButtonCapabilities(session);
    const groups = userButtonMenuGroups(access);
    const dialog = getUserButtonDialog(h.props, model.dialog);
    const close = UserButtonMessage.DialogRequested({ dialog: null });
    const keyHeaderIds = {
      title: h.id("keys-title"),
      description: h.id("keys-description"),
    };
    const panelProps = { baseUrl, locale, messages: h.props.messages };
    const panel = (() => {
      switch (dialog) {
        case "account":
          return (
            access.canManageUserSettings &&
            userPanel(h, {
              title: m.user_form_title(),
              description: m.user_form_description(),
              closeLabel: m.user_account_cancel(),
              close: model.profilePending ? undefined : close,
              children: UserProfileFormFields(h, {
                key: session.user.id,
                props: {
                  ...panelProps,
                  email: displayEmail,
                  name: displayName,
                  image: displayImage,
                  metadata: session.user.metadata,
                },
                onEmit: {
                  Submit: () => close,
                  PendingChanged: ({ pending }) => UserButtonMessage.ProfilePendingChanged({ pending }),
                },
              }),
            })
          );
        case "security":
          return (
            access.canManageUserSettings &&
            userPanel(h, {
              title: m.user_security_title(),
              description: m.user_security_description(),
              closeLabel: m.user_account_cancel(),
              close,
              children: UserSecuritySettingsFields(h, {
                key: session.user.id,
                props: {
                  ...panelProps,
                  userId: session.user.id,
                  email: displayEmail,
                  googleEnabled:
                    (provider &&
                      AsyncResult.getOrElse(provider.config, () => null)
                        ?.authOptions.google) ??
                    true,
                  twoFactorEnabled: session.user.twoFactorEnabled ?? false,
                },
              }),
            })
          );
        case "deleteAccount":
          return (
            access.canDelete &&
            UserDeletionPanel(h, {
              key: session.user.id,
              props: { ...panelProps, userId: session.user.id },
              onEmit: {
                Closed: () => close,
                Deleted: () => UserButtonMessage.AccountDeleted({ baseUrl }),
              },
            })
          );
        case "apiKeys":
          return (
            access.canManageUserSettings &&
            userPanel(h, {
              headerIds: keyHeaderIds,
              closeLabel: m.user_account_cancel(),
              close,
              wide: true,
              children: ApiKeyManagementPanelLive(h, {
                key: session.user.id,
                props: {
                  scope: "user",
                  dialogHeaderIds: keyHeaderIds,
                  ownerId: session.user.id,
                  baseUrl,
                  locale,
                  permissions:
                    h.props.apiKeyPermissions ??
                    provider?.access?.apiKeyPermissions.user,
                  messages: h.props.messages,
                },
              }),
            })
          );
        case "adminUsers":
          return (
            access.canUseAdminSettings &&
            userPanel(h, {
              title: h.props.adminUsers?.title ?? m.user_button_admin_users(),
              description:
                h.props.adminUsers?.description ??
                m.user_button_admin_users_description(),
              closeLabel: m.user_account_cancel(),
              close,
              wide: true,
              children: AdminUsersTable(h, {
                props: { baseUrl, locale, ...h.props.adminUsers },
                onEmit: { SearchChanged: () => undefined },
              }),
            })
          );
        case "adminOrganizations":
          return (
            access.canUseAdminSettings &&
            userPanel(h, {
              title: h.props.adminOrganizations?.title ?? m.user_button_admin_organizations(),
              description:
                h.props.adminOrganizations?.description ??
                m.user_button_admin_organizations_description(),
              closeLabel: m.user_account_cancel(),
              close,
              wide: true,
              children: AdminOrganizationsTable(h, {
                props: { ...h.props.adminOrganizations },
                onEmit: { SearchChanged: () => undefined },
              }),
            })
          );
        default:
          return null;
      }
    })();
    const actions = groups.flat();
    const copy = (action: keyof typeof icons) =>
      (action === "adminUsers"
        ? h.props.adminUsers?.menuLabel
        : action === "adminOrganizations"
          ? h.props.adminOrganizations?.menuLabel
        : undefined) ?? m[userButtonActionLabels[action]]();
    const disabled = (action: keyof typeof icons) =>
      (action === "account" && sessionResult.waiting) ||
      (!isUserButtonDialog(action) && model.pendingAction !== undefined);
    const authError =
      model.failedAction === "signOut"
        ? m.user_button_logout_error()
        : model.failedAction === "stopImpersonating"
          ? m.user_button_stop_impersonating_error()
          : null;
    const badge = h.slots.triggerBadge;
    const menuActions = h.slots.menuActions;
    const size =
      h.props.size === "xs"
        ? "sm"
        : h.props.size === "icon-lg"
          ? "icon"
          : h.props.size === "icon-xs"
            ? "icon-sm"
            : (h.props.size ?? "icon");

    return h.div.class("inline-block").children(
      !h.props.hideTrigger &&
        Menu(h, {
          props: {
            open: model.menuOpen,
            items: actions.map((value) => ({
              value,
              label: copy(value),
              disabled: disabled(value),
            })),
            side: h.props.side ?? "bottom",
            align: "end",
            sideOffset: 4,
          },
          onEmit: {
            RequestedOpen: () => UserButtonMessage.MenuChanged({ open: true }),
            RequestedClose: () =>
              UserButtonMessage.MenuChanged({ open: false }),
            Picked: ({ value }) =>
              !isUserButtonAction(value) ||
              !actions.includes(value) ||
              disabled(value)
                ? undefined
                : isUserButtonDialog(value)
                  ? UserButtonMessage.DialogRequested({ dialog: value })
                  : UserButtonMessage.ActionRequested({
                      action: value,
                      baseUrl,
                    }),
            Highlighted: () => undefined,
            RequestedQuery: () => undefined,
            Settled: () => undefined,
          },
          view: (menu) =>
            h.div.class("inline-block").children(
              menu
                .trigger({
                  element: Button(h, {
                    element: h.button.ref(UserMenuTrigger),
                    variant: h.props.variant ?? "outline",
                    size,
                    class: cn("relative overflow-visible", h.props.className),
                    props: { type: "button" },
                  }),
                })
                .attr("data-auth-slot", "user-trigger")
                .attr("aria-label", m.user_button_aria_label())
                .children(
                  h.span
                    .attr("data-auth-slot", "trigger-visual")
                    .class(classes.triggerVisual)
                    .children(
                      displayImage
                        ? h.img
                            .attr("src", displayImage)
                            .attr("alt", "")
                            .class(classes.triggerImage)
                        : User(h, { size: 18 }),
                    ),
                  h.span
                    .attr("aria-hidden", "true")
                    .class(classes.triggerBadge)
                    .children(badge),
                ),
              MenuPositioner(h, menu, { class: "z-50" }).children(
                MenuPopup(h, menu, { class: classes.menu }).children(
                  access.isImpersonating &&
                    h.span
                      .class(
                        "bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-xs",
                      )
                      .children(m.user_button_impersonating()),
                  AppBrand(h, {
                    props: {
                      label: displayName || displayEmail,
                      subtitle: displayName
                        ? displayEmail
                        : m.user_button_account(),
                      imageSrc: displayImage || undefined,
                      className: classes.menuBrand,
                    },
                    slots: { icon: User(h, { size: 16 }) },
                  }),
                  model.menuOpen && session &&
                    AssociatedProjectsNotice(h, {
                      key: JSON.stringify([baseUrl, session.user.id]),
                      props: {
                        baseUrl,
                        target: { kind: "account", userId: session.user.id },
                        summary: m.user_form_projects_summary(),
                        viewLabel: m.user_form_projects_view(),
                      },
                    }),
                  menuActions,
                  groups.flatMap((group, index) => [
                    (index === 0 || group[0] !== "deleteAccount") &&
                      MenuSeparator(h, menu),
                    ...group.map((action) =>
                      MenuItem(h, menu, {
                        value: action,
                        variant:
                          action === "deleteAccount"
                            ? "destructive"
                            : "default",
                      }).children(icons[action](h, { size: 16 }), copy(action)),
                    ),
                  ]),
                  authError &&
                    h.div
                      .attr("role", "alert")
                      .class(cn("px-2 py-1", classes.actionError))
                      .children(authError),
                ),
              ),
            ),
        }),
      panel,
    );
  },
});

export const userButtonLayers = [
  GetAuthSession.live,
  ...associatedProjectsNoticeLayers,
  ...userButtonActionLayers,
  SaveUserButtonProfile.live,
  GetUserButtonAccounts.live,
  RunUserButtonSecurity.live,
  ...accountDeletionLayers,
  ...adminOrganizationsLayers,
] as const;

export const UserButtonLive = UserButton.pipe(
  Component.provide([...userButtonLayers]),
);
