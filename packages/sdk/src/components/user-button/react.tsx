import { googleLogoPaths } from "../google-logo.js";
import type { AuthApiKey as ApiKey } from "../../auth/schema.js";
import {
  RegistryContext,
  useAtomRefresh,
  useAtomSet,
  useAtomSubscribe,
  useAtomValue,
} from "@effect/atom-react";
import { FormBuilder, FormReact } from "@lucas-barake/effect-form-react";
import {
  type UseNavigateResult,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { Effect, Option, Predicate, Schema } from "effect";
import { useModel } from "@krak-stack/registry/effect-ui-adapter/react";
import { AsyncResult, Atom, AtomRegistry } from "effect/reactivity";
import {
  ArrowLeft,
  Building2,
  KeyRound,
  Loader2,
  LogOutIcon,
  Mail,
  Pencil,
  Plus,
  ShieldCheck,
  StopCircle,
  Trash2,
  UserCircleIcon,
  Users,
  UserIcon,
} from "lucide-react";
import { QRCode } from "react-qr-code";
import {
  type ReactNode,
  createContext,
  useContext,
  useRef,
  useEffect,
  useState,
} from "react";

import { type DataTableColDef } from "@krak-stack/registry/data-table";
import { EditingLocaleSwitcher } from "@krak-stack/registry/editing-locale-switcher";
import {
  effectFormMessages,
  ImageField,
  SubmitButton,
  SubmitError,
  TextAreaField,
  TextField,
} from "@krak-stack/registry/effect-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@krak-stack/registry/copy-button";
import { Dialog } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { authClientApi, authHttpClient } from "../auth-client-api.js";
import { PasswordField } from "../password-field/react.js";
import {
  PasswordResetActions,
  PasswordResetFeedback,
  usePasswordResetRequest,
} from "../password-reset-flow.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import {
  runRefreshAuthSession,
  useAuth,
  useSession,
  type KrakstackAuthLocale,
} from "../auth-provider/react.js";
import { parseApiKeyReferrers } from "../api-key.js";
import { ApiKeyEditForm } from "../api-key-edit-form.js";
import { ApiKeyPermissions } from "../api-key-permissions.js";
import { ApiKeyRateLimit, apiKeyUsagePercent } from "../api-key-rate-limit.js";
import { ApiKeyReferrers } from "../api-key-referrers.js";
import { useLatestAtom, useOpenedOnce } from "../hooks.js";
import { cn } from "../utils.js";
import {
  AuthUIStylesContext,
  AppBrand,
  DataTable,
  DialogFooter,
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
import { AdminOrganizationsTable } from "../admin-organizations/react.js";
import { AdminUsersTable } from "../admin-users/react.js";
import {
  ScrollableDialogBody,
  ScrollableDialogContent,
  ScrollableDialogHeader,
} from "../scrollable-dialog.js";
import type { ProjectAccessLabelCatalog } from "../../access.js";
import { AssociatedProjectsNotice } from "../associated-projects-notice.js";
import { AccountDeletionDialog } from "../account-deletion.js";
import {
  ContactEmailsField,
  ContactPhonesField,
  ContactSocialsField,
  ContactWebsitesField,
  type ContactFieldMessages,
} from "../contact-fields.js";
import {
  ContactMethodsGroup,
  ContactMethodsSection,
} from "../contact-methods/react.js";
import { contactMethodsClasses } from "../contact-methods/classes.js";
import {
  decodeUserMetadata,
  type ContactLocale,
  USER_CONTACT_LIMIT,
} from "../../schema.js";

import {
  UserAccountActionError,
  changeUserPassword,
  disableUserTotp,
  enableUserTotp,
  linkUserGoogle,
  revokeUserAccount,
  saveUserProfile,
  setUserPassword,
  verifyUserTotp,
} from "./account-actions.js";
import {
  userButtonMessages,
  userButtonMessageFns,
  resolveUserButtonLocale,
} from "./messages.js";
import {
  UserButtonModel,
  UserButtonMessage,
  getUserButtonDialog,
  userButtonCapabilities,
  userButtonMenuGroups,
  userButtonIdentity,
  userContactEmailDefaults,
  isUserButtonDialog,
  userButtonActionLabels,
} from "./index.js";
import {
  accountSecurityClasses as securityClasses,
  userButtonClasses as classes,
} from "./classes.js";
import {
  UserContactEmailsForm,
  UserContactPhonesForm,
  UserContactSocialsForm,
  UserContactWebsitesForm,
  type UserButtonDialog,
  type UserButtonProps as SharedUserButtonProps,
  type UserFormType,
} from "./schema.js";

export type { UserButtonMessages } from "./messages.js";
export type { UserButtonDialog } from "./schema.js";
export type { AuthUIClassNames } from "../appearance.js";

export type UserButtonProps = SharedUserButtonProps & {
  classNames?: AuthUIClassNames;
  triggerBadge?: ReactNode;
  renderUnauthenticated?: () => ReactNode;
  menuActions?: ReactNode;
  onDialogChange?: (dialog: UserButtonDialog | null) => void;
};

const getLocale = () =>
  resolveUserButtonLocale(
    globalThis.document?.documentElement.lang || globalThis.navigator?.language,
  );

const UserButtonMessagesContext = createContext(
  userButtonMessageFns(userButtonMessages()),
);
const useUserButtonMessages = () => useContext(UserButtonMessagesContext);

const userContactFieldMessages = (
  m: ReturnType<typeof userButtonMessageFns>,
): ContactFieldMessages => ({
  addEmail: m.user_contact_add_email(),
  addPhone: m.user_contact_add_phone(),
  addSocial: m.user_contact_add_social(),
  addWebsite: m.user_contact_add_website(),
  email: m.user_contact_email_type(),
  extension: m.user_contact_extension(),
  label: m.user_contact_label(),
  phone: m.user_contact_phone_type(),
  platform: m.user_contact_platform(),
  remove: m.user_contact_remove(),
  url: m.user_contact_url(),
});

const changePasswordFormBuilder = FormBuilder.empty
  .addField("currentPassword", Schema.NonEmptyString)
  .addField("newPassword", Schema.NonEmptyString);

const passwordFormBuilder = (required: boolean) =>
  FormBuilder.empty.addField(
    "password",
    required ? Schema.NonEmptyString : Schema.String,
  );

const userFormBuilder = FormBuilder.empty
  .addField("name", Schema.NonEmptyString)
  .addField(
    "image",
    Schema.UndefinedOr(
      Schema.NullOr(Schema.Union([Schema.String, Schema.instanceOf(File)])),
    ),
  )
  .addField("emails", UserContactEmailsForm)
  .addField("phones", UserContactPhonesForm)
  .addField("websites", UserContactWebsitesForm)
  .addField("socials", UserContactSocialsForm);
const totpCodeFormBuilder = FormBuilder.empty.addField(
  "code",
  Schema.NonEmptyString,
);

const apiKeyFormBuilder = FormBuilder.empty
  .addField("name", Schema.NonEmptyString)
  .addField("referrers", Schema.String);

type TotpSetup = {
  totpURI: string;
  backupCodes: string[];
};

type ApiKeySummary = Omit<ApiKey, "key">;

type LinkedAccount = {
  id: string;
  providerId: string;
  accountId: string;
};

type AccountCache = {
  accounts: LinkedAccount[] | null;
  error: string | null;
  reload: () => Promise<void>;
};

const requiresPasswordForAccountRevoke = (accounts: readonly LinkedAccount[]) =>
  accounts.some((account) => account.providerId === "credential");

const userAccountsAtom = Atom.family((baseUrl?: string) =>
  Atom.optimistic(
    Atom.keepAlive(
      Atom.map(
        authClientApi(baseUrl).query("auth", "listAccounts", {
          reactivityKeys: ["user-accounts", baseUrl],
        }),
        AsyncResult.map((accounts) => Array.from(accounts)),
      ),
    ),
  ),
);

const emptyAccountsAtom = Atom.make(Effect.succeed(Array<LinkedAccount>()));

const userApiKeysAtom = Atom.family((baseUrl?: string) =>
  Atom.keepAlive(
    Atom.map(
      authClientApi(baseUrl).query("auth", "apiKeyList", {
        query: { configId: "user" },
        reactivityKeys: ["user-api-keys", baseUrl],
      }),
      AsyncResult.map(({ apiKeys }) => Array.from(apiKeys)),
    ),
  ),
);

const emptyApiKeysAtom = Atom.make(Effect.succeed(Array<ApiKeySummary>()));

export const UserButton = (props: UserButtonProps) => (
  <AuthUIStylesContext.Provider value={props.classNames}>
    <UserButtonContent {...props} />
  </AuthUIStylesContext.Provider>
);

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
  const { model, send } = useModel(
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
  const [changingPassword, setChangingPassword] = useState(false);
  const [settingPassword, setSettingPassword] = useState(false);
  const [totpSetup, setTotpSetup] = useState<TotpSetup | null>(null);
  const [managingTwoFactor, setManagingTwoFactor] = useState(false);
  const [revokingAccount, setRevokingAccount] = useState<LinkedAccount | null>(
    null,
  );
  const [passwordResetVisible, setPasswordResetVisible] = useState(false);
  const passwordReset = usePasswordResetRequest(resolvedBaseUrl);
  const settingsDialog = getUserButtonDialog(
    { dialog: controlledDialog },
    model.dialog,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const shouldLoadAccounts =
    Boolean(session) &&
    (settingsDialog === "account" || settingsDialog === "security");
  const loadedAccountsAtom = userAccountsAtom(resolvedBaseUrl);
  const accountsAtom = shouldLoadAccounts
    ? loadedAccountsAtom
    : emptyAccountsAtom;
  const accountsResult =
    useAtomValue<AsyncResult.AsyncResult<LinkedAccount[], unknown>>(
      accountsAtom,
    );
  const registry = useContext(RegistryContext);
  const authActionError =
    model.failedAction === "signOut"
      ? m.user_button_logout_error()
      : model.failedAction === "stopImpersonating"
        ? m.user_button_stop_impersonating_error()
        : null;

  const accountCache: AccountCache = {
    accounts: AsyncResult.match(accountsResult, {
      onInitial: () => null,
      onFailure: () => null,
      onSuccess: ({ value }) => Array.from(value),
    }),
    error: AsyncResult.match(accountsResult, {
      onInitial: () => null,
      onFailure: () => m.user_accounts_load_error(),
      onSuccess: () => null,
    }),
    reload: async () => {
      registry.refresh(loadedAccountsAtom);
      await Effect.runPromise(
        AtomRegistry.getResult(registry, loadedAccountsAtom, {
          suspendOnWaiting: true,
        }),
      );
    },
  };

  const setSettingsDialog = (
    next:
      | UserButtonDialog
      | null
      | ((current: UserButtonDialog | null) => UserButtonDialog | null),
  ) => {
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
  const metadata = decodeUserMetadata(session.user.metadata);
  const access = userButtonCapabilities(session);
  const {
    isImpersonating,
    canManageUserSettings,
    canUseAdminSettings,
    canDelete,
  } = access;
  const groups = userButtonMenuGroups(access);

  const startPasswordReset = () => {
    if (passwordReset.result.waiting) return;
    if (passwordReset.resendSeconds > 0) {
      setPasswordResetVisible(true);
      return;
    }
    passwordReset.send({
      locale: () => resolvedLocale,
      email: displayEmail,
      redirectTo: `${window.location.origin}/reset-password`,
      onSent: () => setPasswordResetVisible(true),
    });
  };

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
    <UserButtonMessagesContext.Provider value={m}>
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
                getSummary={(count) => m.user_form_projects_summary({ count })}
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
                        {m[userButtonActionLabels[action]]()}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuGroup>
              ))}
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
      <Dialog
        open={canManageUserSettings && settingsDialog === "account"}
        onOpenChange={(open) => {
          setSettingsDialog((current) =>
            open ? "account" : current === "account" ? null : current,
          );
        }}
      >
        <UserForm
          primaryEmail={displayEmail}
          defaultValues={{
            name: displayName ?? "",
            image: displayImage || null,
            emails: userContactEmailDefaults(metadata, displayEmail),
            phones: Array.from(metadata.phones ?? []),
            websites: Array.from(metadata.websites ?? []),
            socials: Array.from(metadata.socials ?? []),
          }}
          error={formError}
          onSubmit={(values) =>
            Effect.gen(function* () {
              setFormError(null);
              yield* saveUserProfile(
                values,
                displayEmail,
                {
                  invalid: m.user_contact_validation_error(),
                  upload: m.user_profile_image_upload_error(),
                },
                resolvedBaseUrl,
              );
              notifyAuthChange();
              setSettingsDialog(null);
            }).pipe(
              Effect.tapError((error) =>
                Effect.sync(() =>
                  setFormError(
                    error instanceof Error
                      ? error.message
                      : m.user_form_update_error(),
                  ),
                ),
              ),
            )
          }
        />
      </Dialog>
      <Dialog
        open={canManageUserSettings && settingsDialog === "security"}
        onOpenChange={(open) => {
          setSettingsDialog((current) =>
            open ? "security" : current === "security" ? null : current,
          );
        }}
        onOpenChangeComplete={(open) => {
          if (open) return;
          // Keep the active page intact until the exit animation has finished.
          setPasswordResetVisible(false);
          setChangingPassword(false);
          setSettingPassword(false);
          setTotpSetup(null);
          setManagingTwoFactor(false);
          setRevokingAccount(null);
        }}
      >
        <ScrollableDialogContent size="3xl">
          <ScrollableDialogHeader>
            <DialogHeader className="gap-4">
              {passwordResetVisible ||
              changingPassword ||
              settingPassword ||
              revokingAccount ||
              managingTwoFactor ? (
                <Button
                  className="h-auto w-fit p-0"
                  type="button"
                  variant="link"
                  disabled={
                    passwordResetVisible && passwordReset.result.waiting
                  }
                  onClick={() => {
                    if (passwordResetVisible) {
                      setPasswordResetVisible(false);
                      return;
                    }
                    setChangingPassword(false);
                    setSettingPassword(false);
                    setTotpSetup(null);
                    setManagingTwoFactor(false);
                    setRevokingAccount(null);
                  }}
                >
                  <ArrowLeft />
                  {m.user_account_back()}
                </Button>
              ) : null}
              <div className="flex min-w-0 flex-col gap-2">
                <DialogTitle className="text-2xl">
                  {passwordResetVisible
                    ? m.user_password_reset_title()
                    : changingPassword
                      ? m.user_account_password_change_title()
                      : settingPassword
                        ? m.user_account_password_set()
                        : revokingAccount
                          ? m.user_account_revoke()
                          : managingTwoFactor
                            ? m.user_two_factor_title()
                            : m.user_security_title()}
                </DialogTitle>
                <DialogDescription>
                  {passwordResetVisible
                    ? m.user_password_reset_description()
                    : changingPassword
                      ? m.user_account_password_change_description()
                      : settingPassword
                        ? m.user_account_password_description()
                        : revokingAccount
                          ? m.user_account_revoke_description({
                              provider: providerName(
                                revokingAccount.providerId,
                                m,
                              ),
                            })
                          : managingTwoFactor
                            ? m.user_two_factor_description()
                            : m.user_security_description()}
                </DialogDescription>
              </div>
            </DialogHeader>
          </ScrollableDialogHeader>
          <ScrollableDialogBody>
            <PasswordResetFeedback
              pending={passwordReset.result.waiting}
              sendingLabel={m.user_password_reset_sending()}
              error={
                AsyncResult.isFailure(passwordReset.result) ? (
                  <p role="alert" className="text-destructive text-sm">
                    {m.user_password_reset_error()}
                  </p>
                ) : null
              }
            />
            {passwordResetVisible ? (
              <PasswordResetActions
                pending={passwordReset.result.waiting}
                resendSeconds={passwordReset.resendSeconds}
                onResend={startPasswordReset}
                resendLabel={m.user_password_reset_resend()}
                countdownLabel={(seconds) =>
                  m.user_password_reset_countdown({ seconds })
                }
              />
            ) : changingPassword ? (
              <ChangePasswordForm
                baseUrl={resolvedBaseUrl}
                onResetPassword={startPasswordReset}
              />
            ) : settingPassword ? (
              <SetPasswordForm
                baseUrl={resolvedBaseUrl}
                onSaved={async () => {
                  await accountCache.reload();
                  setSettingPassword(false);
                }}
              />
            ) : revokingAccount ? (
              <RevokeAccountForm
                onResetPassword={startPasswordReset}
                baseUrl={resolvedBaseUrl}
                account={revokingAccount}
                requirePassword={requiresPasswordForAccountRevoke(
                  accountCache.accounts ?? [],
                )}
                onCancel={() => setRevokingAccount(null)}
                onRevoked={async () => {
                  await accountCache.reload();
                  setRevokingAccount(null);
                }}
              />
            ) : totpSetup ? (
              <VerifyTotpSetup
                baseUrl={resolvedBaseUrl}
                setup={totpSetup}
                onVerified={async () => {
                  await Effect.runPromise(
                    runRefreshAuthSession(resolvedBaseUrl),
                  );
                  setTotpSetup(null);
                  setManagingTwoFactor(false);
                }}
              />
            ) : managingTwoFactor ? (
              <AccountSecuritySettings
                twoFactorEnabled={hasTwoFactorEnabled(session?.user)}
                onResetPassword={startPasswordReset}
                baseUrl={resolvedBaseUrl}
                accountCache={accountCache}
                onSetup={setTotpSetup}
              />
            ) : (
              <div className="flex flex-col gap-6">
                <ConnectedAccounts
                  onChangePassword={() => setChangingPassword(true)}
                  onSetupPassword={() => setSettingPassword(true)}
                  onRevokeAccount={setRevokingAccount}
                  baseUrl={resolvedBaseUrl}
                  accountCache={accountCache}
                  googleEnabled={projectConfig?.authOptions.google ?? true}
                  currentSiteHref={currentSiteHref}
                  navigate={navigate}
                />
                <Separator />
                <section className="flex flex-col gap-6">
                  <div className={securityClasses.sectionHeader}>
                    <div className={securityClasses.heading}>
                      <h2 className={securityClasses.title}>
                        {m.user_two_factor_title()}
                      </h2>
                      <p className="text-muted-foreground text-xs">
                        {m.user_two_factor_description()}
                      </p>
                    </div>
                    <Badge
                      variant={
                        hasTwoFactorEnabled(session?.user)
                          ? "default"
                          : "secondary"
                      }
                    >
                      {hasTwoFactorEnabled(session?.user)
                        ? m.user_two_factor_enabled()
                        : m.user_two_factor_disabled()}
                    </Badge>
                  </div>
                  {hasTwoFactorEnabled(session?.user) ? (
                    <AccountSecuritySettings
                      twoFactorEnabled
                      onResetPassword={startPasswordReset}
                      baseUrl={resolvedBaseUrl}
                      accountCache={accountCache}
                      onSetup={setTotpSetup}
                    />
                  ) : (
                    <Button
                      type="button"
                      className="self-start"
                      onClick={() => setManagingTwoFactor(true)}
                    >
                      {m.user_two_factor_enable_submit()}
                    </Button>
                  )}
                </section>
              </div>
            )}
          </ScrollableDialogBody>
        </ScrollableDialogContent>
      </Dialog>
      <Dialog
        open={canManageUserSettings && settingsDialog === "apiKeys"}
        onOpenChange={(open) => {
          setSettingsDialog((current) =>
            open ? "apiKeys" : current === "apiKeys" ? null : current,
          );
        }}
      >
        <ScrollableDialogContent size="4xl">
          <ApiKeyManager
            baseUrl={resolvedBaseUrl}
            active={settingsDialog === "apiKeys"}
            locale={auth?.locale ?? "en"}
            permissionLabels={auth?.accessLabels ?? undefined}
            permissions={
              apiKeyPermissions ?? auth?.access?.apiKeyPermissions.user ?? {}
            }
          />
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
                    {m.user_button_admin_users()}
                  </DialogTitle>
                  <DialogDescription>
                    {m.user_button_admin_users_description()}
                  </DialogDescription>
                </DialogHeader>
              </ScrollableDialogHeader>
              <ScrollableDialogBody>
                <AdminUsersTable />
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
                    {m.user_button_admin_organizations()}
                  </DialogTitle>
                  <DialogDescription>
                    {m.user_button_admin_organizations_description()}
                  </DialogDescription>
                </DialogHeader>
              </ScrollableDialogHeader>
              <ScrollableDialogBody>
                <AdminOrganizationsTable />
              </ScrollableDialogBody>
            </ScrollableDialogContent>
          </Dialog>
        </>
      ) : null}
    </UserButtonMessagesContext.Provider>
  );
};

function ConnectedAccounts({
  onSetupPassword,
  onRevokeAccount,
  onChangePassword,
  baseUrl,
  accountCache,
  googleEnabled,
  currentSiteHref,
  navigate,
}: {
  onSetupPassword: () => void;
  onRevokeAccount: (account: LinkedAccount) => void;
  onChangePassword: () => void;
  baseUrl?: string | undefined;
  accountCache: AccountCache;
  googleEnabled: boolean;
  currentSiteHref: string;
  navigate: UseNavigateResult<string>;
}) {
  const m = useUserButtonMessages();
  const [error, setError] = useState<string | null>(null);
  const [isLinking, setIsLinking] = useState(false);
  const [linkGoogleAction] = useState(() =>
    authClientApi(baseUrl).runtime.fn(
      (input: { baseUrl: string | undefined; callbackURL: string }) =>
        Effect.gen(function* () {
          setError(null);
          setIsLinking(true);
          const result = yield* linkUserGoogle(
            input.callbackURL,
            input.baseUrl,
          );
          notifyAuthChange();
          yield* Effect.tryPromise(() => accountCache.reload());
          const redirectUrl = result.url;
          if (redirectUrl) {
            yield* Effect.tryPromise(() => navigate({ href: redirectUrl }));
          } else {
            setIsLinking(false);
          }
        }).pipe(
          Effect.catch((cause) =>
            Effect.sync(() => {
              setError(
                cause instanceof Error && cause.message
                  ? cause.message
                  : m.user_account_google_link_error(),
              );
              setIsLinking(false);
            }),
          ),
        ),
    ),
  );
  const linkGoogle = useAtomSet(linkGoogleAction);
  const accounts = accountCache.accounts ?? [];

  const googleAccount = accounts.find(
    (account) => account.providerId === "google",
  );
  const showGoogleAccount = googleEnabled || Boolean(googleAccount);

  const startLinkGoogle = () => {
    if (!googleEnabled) return;
    linkGoogle({ baseUrl, callbackURL: currentSiteHref });
  };

  return (
    <section className={securityClasses.section}>
      <div className={securityClasses.heading}>
        <h2 className={securityClasses.title}>{m.user_accounts_title()}</h2>
        <p className={securityClasses.description}>
          {m.user_accounts_description()}
        </p>
      </div>
      <div className={cn(securityClasses.row, securityClasses.card)}>
        <div className={securityClasses.identity}>
          <span className={securityClasses.icon}>
            <Mail className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className={securityClasses.label}>
              <p className="font-medium">{m.user_account_email_otp_title()}</p>
              <Badge>{m.user_account_email_otp_status()}</Badge>
            </div>
            <p className={securityClasses.description}>
              {m.user_account_email_otp_description()}
            </p>
          </div>
        </div>
      </div>
      <PasswordSettings
        onSetupPassword={onSetupPassword}
        accountCache={accountCache}
        onChangePassword={onChangePassword}
        onRevokeAccount={onRevokeAccount}
      />
      {accountCache.accounts ? (
        <>
          {showGoogleAccount ? (
            <AccountProviderRow
              icon={<GoogleLogo />}
              title={m.user_account_google_title()}
              description={m.user_account_google_description()}
              account={googleAccount}
              connected={Boolean(googleAccount)}
              connectLabel={m.user_account_google_connect()}
              revokeLabel={m.user_account_revoke()}
              isConnecting={isLinking}
              renderDisconnected={undefined}
              onConnect={startLinkGoogle}
              onRevoke={onRevokeAccount}
            />
          ) : null}
        </>
      ) : !accountCache.error ? (
        <p className="text-muted-foreground text-sm">{m.user_loading()}</p>
      ) : null}
      {accountCache.error ? (
        <p className="text-destructive text-sm">{accountCache.error}</p>
      ) : null}
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </section>
  );
}

function AccountProviderRow({
  icon,
  title,
  description,
  account,
  connected,
  connectLabel,
  revokeLabel,
  isConnecting,
  renderDisconnected,
  onConnect,
  onRevoke,
}: {
  icon: ReactNode;
  title: ReactNode;
  description: ReactNode;
  account: LinkedAccount | undefined;
  connected: boolean;
  connectLabel: ReactNode;
  revokeLabel: ReactNode;
  isConnecting?: boolean;
  renderDisconnected: ReactNode | undefined;
  onConnect: () => void;
  onRevoke: (account: LinkedAccount) => void;
}) {
  const m = useUserButtonMessages();
  return (
    <div className={cn("flex flex-col gap-3", securityClasses.card)}>
      <div className={securityClasses.row}>
        <div className={securityClasses.identity}>
          <span className={securityClasses.icon}>{icon}</span>
          <div className="min-w-0">
            <div className={securityClasses.label}>
              <p className="font-medium">{title}</p>
              <Badge variant={connected ? "default" : "secondary"}>
                {connected
                  ? m.user_account_connected()
                  : m.user_account_not_connected()}
              </Badge>
            </div>
            <p className={securityClasses.description}>{description}</p>
          </div>
        </div>
        {connected && account ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => onRevoke(account)}
          >
            {revokeLabel}
          </Button>
        ) : renderDisconnected ? (
          renderDisconnected
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={isConnecting}
            onClick={onConnect}
          >
            {connectLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
      {googleLogoPaths.map((path) => (
        <path key={path.fill} {...path} />
      ))}
    </svg>
  );
}

function PasswordSettings({
  onSetupPassword,
  onRevokeAccount,
  onChangePassword,
  accountCache,
}: {
  onSetupPassword: () => void;
  onRevokeAccount: (account: LinkedAccount) => void;
  onChangePassword: () => void;
  accountCache: AccountCache;
}) {
  const m = useUserButtonMessages();
  const accounts = accountCache.accounts ?? [];

  const passwordAccount = accounts.find(
    (account) => account.providerId === "credential",
  );

  return (
    <section className="flex flex-col gap-4">
      {accountCache.accounts ? (
        <div className="flex flex-col gap-4">
          <div className={cn(securityClasses.row, securityClasses.card)}>
            <div className={securityClasses.identity}>
              <span className={securityClasses.icon}>
                <KeyRound className="size-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <div className={securityClasses.label}>
                  <p className="font-medium">
                    {m.user_account_password_title()}
                  </p>
                  {passwordAccount ? (
                    <Badge>{m.user_account_connected()}</Badge>
                  ) : null}
                </div>
                <p className={securityClasses.description}>
                  {passwordAccount
                    ? m.user_account_password_connected_description()
                    : m.user_account_password_description()}
                </p>
              </div>
            </div>
            {passwordAccount ? (
              <div className={securityClasses.actions}>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onChangePassword}
                >
                  {m.user_account_change()}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onRevokeAccount(passwordAccount)}
                >
                  {m.user_account_revoke()}
                </Button>
              </div>
            ) : (
              <Button type="button" variant="outline" onClick={onSetupPassword}>
                {m.user_account_password_setup()}
              </Button>
            )}
          </div>
        </div>
      ) : !accountCache.error ? (
        <p className="text-muted-foreground text-sm">{m.user_loading()}</p>
      ) : null}
      {accountCache.error ? (
        <p className="text-destructive text-sm">{accountCache.error}</p>
      ) : null}
    </section>
  );
}

function ChangePasswordForm({
  baseUrl,
  onResetPassword,
}: {
  baseUrl?: string | undefined;
  onResetPassword: () => void;
}) {
  const m = useUserButtonMessages();
  const [saved, setSaved] = useState(false);
  const [form] = useState(() =>
    FormReact.make(changePasswordFormBuilder, {
      runtime: authClientApi(baseUrl).runtime,
      fields: { currentPassword: PasswordField, newPassword: PasswordField },
      mode: { validation: "onSubmit" },
      onSubmit: (_, { decoded }) =>
        Effect.sync(() => setSaved(false)).pipe(
          Effect.andThen(
            changeUserPassword(
              decoded.currentPassword,
              decoded.newPassword,
              baseUrl,
            ),
          ),
          Effect.tap(() => Effect.sync(notifyAuthChange)),
          Effect.tap(() => Effect.sync(() => setSaved(true))),
          Effect.mapError(
            (cause) =>
              new UserAccountActionError({
                message:
                  cause instanceof Error
                    ? cause.message
                    : m.user_account_password_change_error(),
                cause: cause,
              }),
          ),
        ),
    }),
  );
  const reset = useAtomSet(form.reset);
  useAtomSubscribe(form.submit, (result) => {
    if (AsyncResult.isSuccess(result)) reset();
  });
  const submit = useAtomSet(form.submit);
  const submitResult = useAtomValue(form.submit);

  return (
    <form.Initialize defaultValues={{ currentPassword: "", newPassword: "" }}>
      <form
        className="flex w-full flex-col gap-3 sm:max-w-md"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          submit();
        }}
      >
        <form.currentPassword
          label={m.user_account_current_password()}
          autoComplete="current-password"
          recovery={{
            label: m.sign_in_forgot_password(),
            onClick: onResetPassword,
          }}
          required
        />
        <form.newPassword
          label={m.user_account_new_password()}
          autoComplete="new-password"
          required
        />
        <SubmitError result={submitResult} />
        {saved ? (
          <p className="text-sm text-green-600">
            {m.user_account_password_change_success()}
          </p>
        ) : null}
        <SubmitButton form={form}>
          {m.user_account_password_change_submit()}
        </SubmitButton>
      </form>
    </form.Initialize>
  );
}

function SetPasswordForm({
  baseUrl,
  onSaved,
}: {
  baseUrl?: string | undefined;
  onSaved: () => Promise<void>;
}) {
  const m = useUserButtonMessages();
  const [form] = useState(() =>
    FormReact.make(passwordFormBuilder(true), {
      runtime: authClientApi(baseUrl).runtime,
      fields: { password: PasswordField },
      mode: { validation: "onSubmit" },
      onSubmit: (_, { decoded }) =>
        setUserPassword(decoded.password, baseUrl).pipe(
          Effect.tap(() => Effect.sync(notifyAuthChange)),
          Effect.flatMap(() => Effect.tryPromise(() => onSaved())),
          Effect.mapError(
            (cause) =>
              new UserAccountActionError({
                message:
                  cause instanceof Error
                    ? cause.message
                    : m.user_account_password_set_error(),
                cause: cause,
              }),
          ),
        ),
    }),
  );
  const submit = useAtomSet(form.submit);
  const submitResult = useAtomValue(form.submit);

  return (
    <form.Initialize defaultValues={{ password: "" }}>
      <form
        className="flex w-full flex-col gap-3 sm:max-w-sm"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          submit();
        }}
      >
        <form.password
          label={m.user_account_new_password()}
          autoComplete="new-password"
          required
        />
        <SubmitError result={submitResult} />
        <SubmitButton form={form}>{m.user_account_password_set()}</SubmitButton>
      </form>
    </form.Initialize>
  );
}

function RevokeAccountForm({
  baseUrl,
  onResetPassword,
  account,
  requirePassword,
  onCancel,
  onRevoked,
}: {
  baseUrl?: string | undefined;
  onResetPassword: () => void;
  account: LinkedAccount;
  requirePassword: boolean;
  onCancel: () => void;
  onRevoked: () => Promise<void>;
}) {
  const m = useUserButtonMessages();
  const [form] = useState(() =>
    FormReact.make(passwordFormBuilder(requirePassword), {
      runtime: authClientApi(baseUrl).runtime,
      fields: { password: PasswordField },
      mode: { validation: "onSubmit" },
      onSubmit: (_, { decoded }) =>
        Effect.gen(function* () {
          yield* revokeUserAccount(
            account,
            requirePassword ? decoded.password : undefined,
            baseUrl,
            {
              verify: m.user_account_password_verify_error(),
              revoke: m.user_account_revoke_error(),
            },
          );
          yield* Effect.sync(notifyAuthChange);
          yield* Effect.tryPromise(onRevoked);
        }).pipe(
          Effect.mapError(
            (cause) =>
              new UserAccountActionError({
                message:
                  cause instanceof Error
                    ? cause.message
                    : m.user_account_password_verify_error(),
                cause: cause,
              }),
          ),
        ),
    }),
  );
  const submit = useAtomSet(form.submit);
  const submitResult = useAtomValue(form.submit);

  return (
    <form.Initialize defaultValues={{ password: "" }}>
      <form
        className="flex w-full flex-col gap-3 sm:max-w-md"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          submit();
        }}
      >
        {requirePassword ? (
          <form.password
            label={m.user_field_password()}
            autoComplete="current-password"
            recovery={{
              label: m.sign_in_forgot_password(),
              onClick: onResetPassword,
            }}
            required
          />
        ) : null}
        <SubmitError result={submitResult} />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            {m.user_account_cancel()}
          </Button>
          {requirePassword ? (
            <SubmitButton form={form}>{m.user_confirm_password()}</SubmitButton>
          ) : (
            <Button
              type="button"
              disabled={submitResult.waiting}
              onClick={() => submit()}
            >
              {submitResult.waiting ? (
                <Loader2 data-icon="inline-start" className="animate-spin" />
              ) : null}
              {m.user_account_confirm_revoke()}
            </Button>
          )}
        </div>
      </form>
    </form.Initialize>
  );
}

const providerName = (
  providerId: string,
  m: ReturnType<typeof userButtonMessageFns>,
) => {
  if (providerId === "google") return m.user_account_google_title();
  if (providerId === "credential") return m.user_account_password_title();
  return providerId;
};

const UserForm = <E,>({
  defaultValues,
  primaryEmail,
  error,
  onSubmit,
}: {
  defaultValues: UserFormType;
  primaryEmail: string;
  error?: string | null;
  onSubmit: (values: UserFormType) => Effect.Effect<void, E>;
}) => {
  const auth = useAuth();
  const m = useUserButtonMessages();
  const [editingLocale, setEditingLocale] =
    useState<ContactLocale>(getLocale());
  const [form] = useState(() =>
    FormReact.make(userFormBuilder, {
      fields: {
        name: TextField,
        image: ImageField,
        emails: ContactEmailsField,
        phones: ContactPhonesField,
        websites: ContactWebsitesField,
        socials: ContactSocialsField,
      },
      mode: { validation: "onSubmit" },
      onSubmit: (_, { decoded }) =>
        onSubmit({ ...decoded, image: decoded.image ?? null }).pipe(
          Effect.mapError(
            (cause) =>
              new UserAccountActionError({
                message:
                  cause instanceof Error
                    ? cause.message
                    : m.user_form_update_error(),
                cause: cause,
              }),
          ),
        ),
    }),
  );
  const submit = useAtomSet(form.submit);

  return (
    <form.Initialize defaultValues={defaultValues}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          submit();
        }}
      >
        <ScrollableDialogContent size="3xl">
          <ScrollableDialogHeader>
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {m.user_form_title()}
              </DialogTitle>
              <DialogDescription>{m.user_form_description()}</DialogDescription>
            </DialogHeader>
          </ScrollableDialogHeader>
          <ScrollableDialogBody className="flex flex-col gap-4" padding="form">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-sm leading-none font-medium">
                {m.user_profile_title()}
              </h2>
              <p className="text-muted-foreground text-sm">
                {m.user_profile_description()}
              </p>
            </div>
            <form.image
              label={m.user_profile_photo_upload_label()}
              size={{
                width: 40,
                height: 40,
                suggestedWidth: 512,
                suggestedHeight: 512,
              }}
            />
            <form.name
              label={m.user_form_name_label()}
              autoComplete="name"
              required
            />
            <Separator />
            <ContactMethodsSection
              title={m.user_contact_title()}
              description={m.user_contact_description()}
              localeControl={
                <EditingLocaleSwitcher
                  locale={auth?.locale}
                  value={editingLocale}
                  onValueChange={(value) =>
                    setEditingLocale(value === "fr" ? "fr" : "en")
                  }
                />
              }
            >
              <ContactMethodsGroup title={m.user_contact_email_type()}>
                <div className={contactMethodsClasses.primary}>
                  <FieldLabel htmlFor="user-primary-contact-email">
                    {m.user_contact_primary()}
                  </FieldLabel>
                  <Input
                    id="user-primary-contact-email"
                    className="mt-2"
                    type="email"
                    value={primaryEmail}
                    readOnly
                  />
                </div>
                <form.emails
                  locale={editingLocale}
                  maxItems={USER_CONTACT_LIMIT - 1}
                  messages={userContactFieldMessages(m)}
                />
              </ContactMethodsGroup>
              <ContactMethodsGroup title={m.user_contact_phone_type()}>
                <form.phones
                  locale={editingLocale}
                  maxItems={USER_CONTACT_LIMIT}
                  messages={userContactFieldMessages(m)}
                />
              </ContactMethodsGroup>
              <ContactMethodsGroup title={m.user_contact_website_type()}>
                <form.websites
                  locale={editingLocale}
                  maxItems={USER_CONTACT_LIMIT}
                  messages={userContactFieldMessages(m)}
                />
              </ContactMethodsGroup>
              <ContactMethodsGroup title={m.user_contact_social_type()}>
                <form.socials
                  locale={editingLocale}
                  maxItems={USER_CONTACT_LIMIT}
                  messages={userContactFieldMessages(m)}
                />
              </ContactMethodsGroup>
            </ContactMethodsSection>
          </ScrollableDialogBody>
          <DialogFooter className="-mx-6 -mb-6 border-t px-6 py-4">
            <div className="flex flex-col gap-3">
              {error && (
                <p role="alert" className="text-destructive text-sm">
                  {error}
                </p>
              )}
              <SubmitButton form={form} />
            </div>
          </DialogFooter>
        </ScrollableDialogContent>
      </form>
    </form.Initialize>
  );
};

function AccountSecuritySettings({
  twoFactorEnabled,
  baseUrl,
  onResetPassword,
  accountCache,
  onSetup,
}: {
  twoFactorEnabled: boolean;
  baseUrl?: string | undefined;
  onResetPassword: () => void;
  accountCache: AccountCache;
  onSetup: (setup: TotpSetup) => void;
}) {
  const m = useUserButtonMessages();
  const [message, setMessage] = useState<string | null>(null);
  const requirePassword = accountCache.accounts
    ? accountCache.accounts.some(
        (account) => account.providerId === "credential",
      )
    : null;

  return (
    <div className="flex flex-col gap-6">
      {requirePassword === null ? (
        <p
          className={
            accountCache.error
              ? "text-destructive text-sm"
              : "text-muted-foreground text-sm"
          }
        >
          {accountCache.error ?? m.user_loading()}
        </p>
      ) : twoFactorEnabled ? (
        <DisableTotpForm
          onResetPassword={onResetPassword}
          baseUrl={baseUrl}
          requirePassword={requirePassword}
          onDisabled={async () => {
            setMessage(m.user_two_factor_disabled_message());
            await Effect.runPromise(runRefreshAuthSession(baseUrl));
          }}
        />
      ) : (
        <EnableTotpForm
          onResetPassword={onResetPassword}
          baseUrl={baseUrl}
          requirePassword={requirePassword}
          onEnabled={onSetup}
        />
      )}
      {message ? (
        <p className="text-muted-foreground text-sm">{message}</p>
      ) : null}
    </div>
  );
}

function EnableTotpForm({
  baseUrl,
  onResetPassword,
  requirePassword,
  onEnabled,
}: {
  baseUrl?: string | undefined;
  onResetPassword: () => void;
  requirePassword: boolean;
  onEnabled: (setup: TotpSetup) => void;
}) {
  const m = useUserButtonMessages();
  const [form] = useState(() =>
    FormReact.make(passwordFormBuilder(requirePassword), {
      runtime: authClientApi(baseUrl).runtime,
      fields: { password: PasswordField },
      mode: { validation: "onSubmit" },
      onSubmit: (_, { decoded }) =>
        enableUserTotp(
          requirePassword ? decoded.password : undefined,
          baseUrl,
        ).pipe(
          Effect.tap((result) =>
            Effect.sync(() =>
              onEnabled({
                totpURI: result.totpURI,
                backupCodes: Array.from(result.backupCodes),
              }),
            ),
          ),
          Effect.mapError(
            (cause) =>
              new UserAccountActionError({
                message:
                  cause instanceof Error
                    ? cause.message
                    : m.user_two_factor_enable_error(),
                cause: cause,
              }),
          ),
        ),
    }),
  );
  const submit = useAtomSet(form.submit);
  const submitResult = useAtomValue(form.submit);
  const startedPasswordlessSetup = useRef(false);

  useEffect(() => {
    if (requirePassword || startedPasswordlessSetup.current) return;
    startedPasswordlessSetup.current = true;
    submit();
  }, [requirePassword, submit]);

  return (
    <form.Initialize defaultValues={{ password: "" }}>
      <form
        className="flex max-w-md flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          submit();
        }}
      >
        {requirePassword ? (
          <form.password
            label={m.user_field_password()}
            autoComplete="current-password"
            recovery={{
              label: m.sign_in_forgot_password(),
              onClick: onResetPassword,
            }}
            required
          />
        ) : null}
        <SubmitError result={submitResult} />
        {requirePassword ? (
          <SubmitButton form={form}>{m.user_confirm_password()}</SubmitButton>
        ) : (
          <Button
            type="button"
            disabled={submitResult.waiting}
            onClick={() => submit()}
          >
            {submitResult.waiting ? (
              <Loader2 data-icon="inline-start" className="animate-spin" />
            ) : null}
            {m.user_two_factor_enable_submit()}
          </Button>
        )}
      </form>
    </form.Initialize>
  );
}

function VerifyTotpSetup({
  baseUrl,
  setup,
  onVerified,
}: {
  baseUrl?: string | undefined;
  setup: TotpSetup;
  onVerified: () => Promise<void>;
}) {
  const m = useUserButtonMessages();
  const [form] = useState(() =>
    FormReact.make(totpCodeFormBuilder, {
      runtime: authClientApi(baseUrl).runtime,
      fields: { code: TextField },
      mode: { validation: "onSubmit" },
      onSubmit: (_, { decoded }) =>
        verifyUserTotp(decoded.code, baseUrl).pipe(
          Effect.tap(() => Effect.sync(notifyAuthChange)),
          Effect.flatMap(() => Effect.tryPromise(() => onVerified())),
          Effect.mapError(
            (cause) =>
              new UserAccountActionError({
                message:
                  cause instanceof Error
                    ? cause.message
                    : m.user_two_factor_verify_error(),
                cause: cause,
              }),
          ),
        ),
    }),
  );
  const submit = useAtomSet(form.submit);
  const submitResult = useAtomValue(form.submit);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-4 rounded-lg border p-4 text-center sm:p-6">
        <div className="rounded-xl border bg-white p-3">
          <QRCode
            value={setup.totpURI}
            title={m.user_two_factor_scan_title()}
            className="size-44 max-w-full"
          />
        </div>
        <p className="text-muted-foreground max-w-md text-sm">
          {m.user_two_factor_scan_description()}
        </p>
      </div>
      <div className="flex flex-col gap-3 rounded-lg border p-4">
        <div className="bg-muted/40 grid gap-2 rounded-md p-3 font-mono text-sm sm:grid-cols-2">
          {setup.backupCodes.map((code) => (
            <span key={code}>{code}</span>
          ))}
        </div>
        <p className="text-muted-foreground text-sm">
          {m.user_two_factor_backup_codes_warning()}
        </p>
      </div>
      <form.Initialize defaultValues={{ code: "" }}>
        <form
          className="flex w-full max-w-sm flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            submit();
          }}
        >
          <form.code
            label={m.user_two_factor_code()}
            autoComplete="one-time-code"
            inputMode="numeric"
            required
          />
          <SubmitError result={submitResult} />
          <SubmitButton form={form} />
        </form>
      </form.Initialize>
    </div>
  );
}

function DisableTotpForm({
  baseUrl,
  onResetPassword,
  requirePassword,
  onDisabled,
}: {
  baseUrl?: string | undefined;
  onResetPassword: () => void;
  requirePassword: boolean;
  onDisabled: () => Promise<void>;
}) {
  const m = useUserButtonMessages();
  const [form] = useState(() =>
    FormReact.make(passwordFormBuilder(requirePassword), {
      runtime: authClientApi(baseUrl).runtime,
      fields: { password: PasswordField },
      mode: { validation: "onSubmit" },
      onSubmit: (_, { decoded }) =>
        disableUserTotp(
          requirePassword ? decoded.password : undefined,
          baseUrl,
        ).pipe(
          Effect.tap(() => Effect.sync(notifyAuthChange)),
          Effect.flatMap(() => Effect.tryPromise(() => onDisabled())),
          Effect.mapError(
            (cause) =>
              new UserAccountActionError({
                message:
                  cause instanceof Error
                    ? cause.message
                    : m.user_two_factor_disable_error(),
                cause: cause,
              }),
          ),
        ),
    }),
  );
  const submit = useAtomSet(form.submit);
  const submitResult = useAtomValue(form.submit);

  return (
    <form.Initialize defaultValues={{ password: "" }}>
      <form
        className="flex max-w-md flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          submit();
        }}
      >
        {requirePassword ? (
          <form.password
            label={m.user_field_password()}
            autoComplete="current-password"
            recovery={{
              label: m.sign_in_forgot_password(),
              onClick: onResetPassword,
            }}
            required
          />
        ) : null}
        <SubmitError result={submitResult} />
        {requirePassword ? (
          <SubmitButton form={form}>{m.user_confirm_password()}</SubmitButton>
        ) : (
          <Button
            type="button"
            disabled={submitResult.waiting}
            onClick={() => submit()}
          >
            {submitResult.waiting ? (
              <Loader2 data-icon="inline-start" className="animate-spin" />
            ) : null}
            {effectFormMessages().submit}
          </Button>
        )}
      </form>
    </form.Initialize>
  );
}

function ApiKeyManager({
  baseUrl,
  active,
  locale,
  permissionLabels,
  permissions = {},
}: {
  baseUrl?: string | undefined;
  active: boolean;
  locale: KrakstackAuthLocale;
  permissionLabels?: ProjectAccessLabelCatalog | undefined;
  permissions?: Readonly<Record<string, ReadonlyArray<string>>>;
}) {
  const m = useUserButtonMessages();
  const hasOpened = useOpenedOnce(active);
  const loadedKeysAtom = userApiKeysAtom(baseUrl);
  const keysAtom = hasOpened ? loadedKeysAtom : emptyApiKeysAtom;
  const keysResult =
    useAtomValue<AsyncResult.AsyncResult<ApiKeySummary[], unknown>>(keysAtom);
  const refreshLoadedKeys = useAtomRefresh(loadedKeysAtom);
  const refreshEmptyKeys = useAtomRefresh(emptyApiKeysAtom);
  const refreshKeys = hasOpened ? refreshLoadedKeys : refreshEmptyKeys;
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingKey, setEditingKey] = useState<ApiKeySummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const permissionOptions = getPermissionOptions(permissions);
  const [selectedPermissions, setSelectedPermissions] = useState<
    Record<string, boolean>
  >({});
  const keys = AsyncResult.match(keysResult, {
    onInitial: () => [],
    onFailure: () => [],
    onSuccess: ({ value }) => Array.from(value),
  });
  const keysError = AsyncResult.match(keysResult, {
    onInitial: () => null,
    onFailure: () => m.user_api_keys_load_error(),
    onSuccess: () => null,
  });
  const loading = keysResult._tag === "Initial";
  const permissionOptionsAtom = useLatestAtom(permissionOptions);
  const selectedPermissionsAtom = useLatestAtom(selectedPermissions);
  const [createForm] = useState(() =>
    FormReact.make(apiKeyFormBuilder, {
      runtime: authClientApi(baseUrl).runtime,
      fields: { name: TextField, referrers: TextAreaField },
      mode: { validation: "onSubmit" },
      onSubmit: (_, { decoded, get }) =>
        Effect.gen(function* () {
          setCreatedKey(null);
          const referrers = yield* Effect.try({
            try: () =>
              parseApiKeyReferrers(
                decoded.referrers,
                m.user_api_key_referrers_error(),
              ),
            catch: (cause) =>
              new UserAccountActionError({
                message:
                  cause instanceof Error
                    ? cause.message
                    : m.user_api_key_create_error(),
                cause,
              }),
          });
          const client = yield* authHttpClient(baseUrl);
          return yield* client.authExtra.createApiKey({
            payload: {
              configId: "user",
              name: decoded.name.trim(),
              permissions: getSelectedPermissionObject(
                get(permissionOptionsAtom),
                get(selectedPermissionsAtom),
              ),
              referrers,
            },
          });
        }).pipe(
          Effect.tap((created) =>
            Effect.sync(() => {
              setCreatedKey(created.key);
              setSelectedPermissions({});
              refreshKeys();
            }),
          ),
          Effect.mapError(
            (cause) =>
              new UserAccountActionError({
                message:
                  cause instanceof Error
                    ? cause.message
                    : m.user_api_key_create_error(),
                cause: cause,
              }),
          ),
        ),
    }),
  );
  const resetCreateForm = useAtomSet(createForm.reset);
  useAtomSubscribe(createForm.submit, (result) => {
    if (AsyncResult.isSuccess(result)) resetCreateForm();
  });
  const submitCreateForm = useAtomSet(createForm.submit);
  const createSubmitResult = useAtomValue(createForm.submit);

  const togglePermission = (id: string, checked: boolean) => {
    setSelectedPermissions((current) => ({ ...current, [id]: checked }));
  };

  const [deleteKeyAction] = useState(() =>
    authClientApi(baseUrl).runtime.fn((key: ApiKeySummary) =>
      authHttpClient(baseUrl).pipe(
        Effect.flatMap((client) =>
          client.auth.apiKeyDelete({
            payload: { configId: "user", keyId: key.id },
          }),
        ),
        Effect.tap(() => Effect.sync(refreshKeys)),
        Effect.catch((cause) =>
          Effect.sync(() =>
            setError(
              cause instanceof Error && cause.message
                ? cause.message
                : m.user_api_key_delete_error(),
            ),
          ),
        ),
      ),
    ),
  );
  const deleteKey = useAtomSet(deleteKeyAction);

  return (
    <>
      <ScrollableDialogHeader>
        <DialogHeader className="gap-4">
          {creating || editingKey ? (
            <Button
              className="h-auto w-fit p-0"
              onClick={() => {
                setCreating(false);
                setCreatedKey(null);
                setEditingKey(null);
              }}
              type="button"
              variant="link"
            >
              <ArrowLeft />
              {m.user_api_key_back()}
            </Button>
          ) : null}
          <div className="flex min-w-0 flex-col gap-2">
            <DialogTitle className="text-2xl">
              {editingKey
                ? m.user_api_key_edit_title()
                : createdKey
                  ? m.user_api_key_created_title()
                  : creating
                    ? m.user_api_key_create_title()
                    : m.user_api_keys_title()}
            </DialogTitle>
            <DialogDescription>
              {editingKey
                ? m.user_api_key_edit_description()
                : createdKey
                  ? m.user_api_key_created_description()
                  : creating
                    ? m.user_api_key_create_description()
                    : m.user_api_keys_description()}
            </DialogDescription>
          </div>
          {!creating && !editingKey ? (
            <Button
              className="w-fit"
              onClick={() => {
                setCreatedKey(null);
                setCreating(true);
              }}
              type="button"
            >
              <Plus />
              {m.user_api_key_create_title()}
            </Button>
          ) : null}
        </DialogHeader>
      </ScrollableDialogHeader>
      <ScrollableDialogBody className="flex min-w-0 flex-col gap-5">
        {creating && !createdKey ? (
          <section className="w-full">
            <createForm.Initialize defaultValues={{ name: "", referrers: "" }}>
              <form
                className="flex flex-col gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  submitCreateForm();
                }}
              >
                <createForm.name label={m.user_api_key_name()} required />
                <createForm.referrers
                  label={m.user_api_key_referrers()}
                  description={m.user_api_key_referrers_description()}
                  placeholder={m.user_api_key_referrers_placeholder()}
                  rows={3}
                />
                <ApiKeyPermissions
                  clearAllLabel={m.user_api_key_permissions_clear_all()}
                  description={m.user_api_key_permissions_description()}
                  idPrefix="user-create"
                  permissions={permissions}
                  labels={permissionLabels}
                  selectAllLabel={m.user_api_key_permissions_select_all()}
                  selected={selectedPermissions}
                  title={m.user_api_key_permissions()}
                  onChange={togglePermission}
                  onChangeAll={(ids, checked) =>
                    setSelectedPermissions((current) => ({
                      ...current,
                      ...Object.fromEntries(ids.map((id) => [id, checked])),
                    }))
                  }
                />
                <SubmitError result={createSubmitResult} />
                <SubmitButton form={createForm} />
              </form>
            </createForm.Initialize>
          </section>
        ) : null}
        {creating && createdKey ? (
          <div className="flex min-w-0 flex-col gap-3">
            <div className="bg-muted/50 flex min-w-0 items-center justify-between gap-3 rounded-md border px-3 py-2">
              <code className="block min-w-0 flex-1 overflow-x-auto text-sm whitespace-nowrap">
                {createdKey}
              </code>
              <CopyButton
                className="shrink-0"
                locale={locale}
                value={createdKey}
                variant="ghost"
              />
            </div>
          </div>
        ) : null}
        {!creating && !editingKey && keysError ? (
          <p className="text-destructive text-sm">{keysError}</p>
        ) : null}
        {!creating && !editingKey && error ? (
          <p className="text-destructive text-sm">{error}</p>
        ) : null}
        {!creating && !editingKey ? (
          <div className="max-w-full min-w-0">
            <DataTable
              columnDefs={apiKeyColumns({ m })}
              rowData={keys}
              features={{
                export: { baseName: m.user_api_keys_export_file_name() },
                gallery: false,
                rowActions: {
                  items: apiKeyRowActions({
                    m,
                    onDelete: deleteKey,
                    onEdit: (key) => setEditingKey(key),
                  }),
                },
              }}
              status={{
                empty: loading ? m.user_loading() : m.table_empty(),
                loading,
              }}
            />
          </div>
        ) : null}
        {editingKey ? (
          <ApiKeyEditForm
            baseUrl={baseUrl}
            key={editingKey.id}
            configId="user"
            keyData={editingKey}
            permissions={permissions}
            permissionLabels={permissionLabels}
            messages={{
              clearAll: m.user_api_key_permissions_clear_all(),
              enabled: m.user_api_key_enabled(),
              name: m.user_api_key_name(),
              referrers: m.user_api_key_referrers(),
              referrersDescription: m.user_api_key_referrers_description(),
              referrersError: m.user_api_key_referrers_error(),
              referrersPlaceholder: m.user_api_key_referrers_placeholder(),
              permissions: m.user_api_key_permissions(),
              permissionsDescription: m.user_api_key_permissions_description(),
              selectAll: m.user_api_key_permissions_select_all(),
              updateError: m.user_api_key_update_error(),
            }}
            onSaved={() => {
              refreshKeys();
              setEditingKey(null);
            }}
          />
        ) : null}
      </ScrollableDialogBody>
    </>
  );
}

const apiKeyColumns = ({
  m,
}: {
  m: ReturnType<typeof userButtonMessageFns>;
}): DataTableColDef<ApiKeySummary>[] => [
  {
    field: "name",
    headerName: m.user_api_key_name(),
    cellRenderer: ({ data }) => (
      <div className="min-w-0">
        <p className="truncate font-medium">
          {data.name ?? m.user_api_key_hidden()}
        </p>
      </div>
    ),
  },
  {
    field: "enabled",
    headerName: m.user_api_key_status(),
    cellRenderer: ({ data }) => (
      <Badge variant={data.enabled ? "default" : "secondary"}>
        {data.enabled ? m.user_api_key_enabled() : m.user_api_key_disabled()}
      </Badge>
    ),
  },
  {
    colId: "referrers",
    valueGetter: ({ data }) => data.metadata,
    headerName: m.user_api_key_referrers_column(),
    cellRenderer: ({ data }) => (
      <ApiKeyReferrers
        metadata={data.metadata}
        unrestrictedLabel={m.user_api_key_referrers_any()}
      />
    ),
  },
  {
    colId: "rateLimit",
    valueGetter: ({ data }) => apiKeyUsagePercent(data),
    headerName: m.user_api_key_rate_limit(),
    cellRenderer: ({ data }) => (
      <ApiKeyRateLimit
        keyData={data}
        messages={{
          disabled: m.user_api_key_disabled(),
          none: m.user_api_key_window_none(),
          unlimited: m.user_api_key_unlimited(),
          usage: m.user_api_key_usage(),
          windowDays: (count) => m.user_api_key_window_days({ count }),
          windowHours: (count) => m.user_api_key_window_hours({ count }),
          windowMinutes: (count) => m.user_api_key_window_minutes({ count }),
          windowSeconds: (count) => m.user_api_key_window_seconds({ count }),
        }}
      />
    ),
  },
  {
    field: "permissions",
    headerName: m.user_api_key_permissions(),
    type: "list",
    typeOptions: {
      getItems: (data) =>
        formatPermissions(data.permissions).map((label) => ({ label })),
      emptyLabel: m.user_api_key_no_permissions(),
      visibleCount: 1,
    },
  },
];

const apiKeyRowActions = ({
  m,
  onDelete,
  onEdit,
}: {
  m: ReturnType<typeof userButtonMessageFns>;
  onDelete: (key: ApiKeySummary) => void;
  onEdit: (key: ApiKeySummary) => void;
}) => [
  {
    name: m.user_api_key_edit_title(),
    icon: <Pencil />,
    onClick: onEdit,
  },
  {
    name: m.user_delete(),
    icon: <Trash2 />,
    variant: "destructive" as const,
    onClick: onDelete,
  },
];

const getPermissionId = (resource: string, action: string) =>
  `${resource}:${action}`;

const PermissionRecord = Schema.Record(
  Schema.String,
  Schema.Array(Schema.String),
);
const isPermissionRecord = Schema.is(PermissionRecord);

const formatPermissions = (permissions: typeof Schema.Unknown.Type) => {
  if (!isPermissionRecord(permissions)) return [];

  return Object.entries(permissions).flatMap(([resource, actions]) =>
    actions.map((action) => `${resource}:${action}`),
  );
};

const getPermissionOptions = (
  permissions: Readonly<Record<string, ReadonlyArray<string>>>,
) =>
  Object.entries(permissions).flatMap(([resource, actions]) =>
    actions.map((action) => ({
      id: getPermissionId(resource, action),
      resource,
      action,
    })),
  );

const getSelectedPermissionObject = (
  options: ReturnType<typeof getPermissionOptions>,
  selected: Record<string, boolean>,
) => {
  const permissions: Record<string, string[]> = {};

  for (const option of options) {
    if (!selected[option.id]) continue;
    permissions[option.resource] = [
      ...(permissions[option.resource] ?? []),
      option.action,
    ];
  }

  return permissions;
};

const TwoFactorUser = Schema.Struct({ twoFactorEnabled: Schema.Boolean });

const hasTwoFactorEnabled = (user: typeof Schema.Unknown.Type) =>
  Option.exists(
    Schema.decodeUnknownOption(TwoFactorUser)(user),
    (decoded) => decoded.twoFactorEnabled,
  );
