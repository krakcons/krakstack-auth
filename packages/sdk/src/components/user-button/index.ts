import { Effect, Option, Schema } from "effect";
import { Command, Component, Query, UiSchema } from "effect/ui";
import type { AuthSessionResponse } from "../../auth/schema.js";
import { ExtraAssociatedProjects } from "../../extra/schema.js";
import {
  UserMetadata,
  type ContactEmail as ContactEmailValue,
  type ContactTranslation,
} from "../../schema.js";
import { authHttpClient } from "../auth-client-api.js";
import { deletionControlsEnabled } from "../deletion-visibility.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import {
  GetActiveAuthOrganization,
  GetAuthInvitations,
  GetAuthOrganizations,
  GetAuthSession,
} from "../auth-provider/index.js";
import { assetUrl } from "../utils.js";
import { defaultMessages, type UserButtonMessageKey } from "./messages.js";
import {
  UserButtonDialogSchema,
  UserButtonPropsSchema,
  type UserButtonDialog,
  type UserButtonProps,
  type UserFormType,
} from "./schema.js";

const UserRole = Schema.Struct({ role: Schema.String });

const hasRole = (role: typeof Schema.Unknown.Type, roles: readonly string[]) => {
  const decoded = Schema.decodeUnknownOption(Schema.String)(role);
  return (
    Option.isSome(decoded) &&
    decoded.value.split(",").some((item) => roles.includes(item.trim().toLowerCase()))
  );
};

const hasAdminRole = (user: typeof Schema.Unknown.Type) => {
  const decoded = Schema.decodeUnknownOption(UserRole)(user);
  return Option.isSome(decoded) && hasRole(decoded.value.role, ["admin"]);
};

export const userContactEmailDefaults = (
  metadata: UserMetadata,
  email: string,
): ContactEmailValue[] =>
  (metadata.emails ?? []).filter(
    (contact) => contact.email.trim().toLowerCase() !== email.trim().toLowerCase(),
  );

export const userPrimaryContactEmail = (email: string): ContactEmailValue => ({
  email,
  translations: [
    { locale: "en", label: defaultMessages.en.user_contact_primary },
    { locale: "fr", label: defaultMessages.fr.user_contact_primary },
  ],
});

const decodeUserMetadataForm = Schema.decodeUnknownSync(UserMetadata);

export const userMetadataFromForm = (value: UserFormType): UserMetadata => {
  const localized = (
    translations: ReadonlyArray<ContactTranslation> | undefined,
  ): ContactTranslation[] =>
    (translations ?? []).flatMap((translation) => {
      const label = translation.label.trim();
      return label ? [{ ...translation, label }] : [];
    });
  const emails = value.emails.flatMap((email) => {
    const address = email.email.trim();
    return address ? [{ email: address, translations: localized(email.translations) }] : [];
  });
  const phones = value.phones.flatMap((phone) => {
    const number = phone.number.trim();
    if (!number) return [];

    const normalized = {
      number,
      translations: localized(phone.translations),
    };
    const extension = phone.extension?.trim();
    return extension ? [{ ...normalized, extension }] : [normalized];
  });
  const websites = value.websites.flatMap((website) => {
    const url = website.url.trim();
    return url ? [{ url, translations: localized(website.translations) }] : [];
  });
  const socials = value.socials.flatMap((social) => {
    const url = social.url.trim();
    return url
      ? [
          {
            platform: social.platform,
            url,
            translations: localized(social.translations),
          },
        ]
      : [];
  });

  return decodeUserMetadataForm({ emails, phones, websites, socials });
};

export const userButtonIdentity = (user: AuthSessionResponse["user"], baseUrl?: string) => ({
  displayName: user.name.trim(),
  displayEmail: user.email.trim(),
  displayImage: assetUrl(user.image, baseUrl),
});

export const userButtonCapabilities = (
  session: AuthSessionResponse,
  deletionEnabled = deletionControlsEnabled,
) => {
  const isImpersonating = Boolean(session.session.impersonatedBy);
  const isOrganizationImpersonating = Boolean(session.session.impersonatedByOrganizationId);
  return {
    isImpersonating,
    canManageUserSettings: !isOrganizationImpersonating,
    canUseAdminSettings: !isOrganizationImpersonating && hasAdminRole(session.user),
    canDelete: deletionEnabled && !isImpersonating && !isOrganizationImpersonating,
  };
};

const UserButtonAction = Schema.Union([
  UserButtonDialogSchema,
  Schema.Literals(["signOut", "stopImpersonating"]),
]);
export type UserButtonAction = typeof UserButtonAction.Type;
export const isUserButtonDialog = Schema.is(UserButtonDialogSchema);
export const isUserButtonAction = Schema.is(UserButtonAction);

export const userButtonActionLabels = {
  account: "user_button_account",
  security: "user_button_security",
  apiKeys: "user_button_api_keys",
  deleteAccount: "user_delete_title",
  adminUsers: "user_button_admin_users",
  adminOrganizations: "user_button_admin_organizations",
  stopImpersonating: "user_button_stop_impersonating",
  signOut: "user_button_logout",
} as const satisfies Record<UserButtonAction, UserButtonMessageKey>;

export const userButtonMenuGroups = (access: ReturnType<typeof userButtonCapabilities>) =>
  [
    access.canManageUserSettings ? (["account", "security", "apiKeys"] as const) : [],
    access.canDelete ? (["deleteAccount"] as const) : [],
    [
      ...(access.canUseAdminSettings ? (["adminUsers", "adminOrganizations"] as const) : []),
      ...(access.isImpersonating ? (["stopImpersonating"] as const) : []),
    ],
    ["signOut"] as const,
  ].filter((group) => group.length > 0);

export const getUserButtonDialog = (
  props: Pick<UserButtonProps, "dialog">,
  localDialog: UserButtonDialog | null,
) => (props.dialog === undefined ? localDialog : props.dialog);

const signOutUser = (baseUrl?: string) =>
  authHttpClient(baseUrl).pipe(Effect.flatMap((client) => client.auth.signOut({ payload: {} })));

const stopUserImpersonation = (baseUrl?: string) =>
  authHttpClient(baseUrl).pipe(
    Effect.flatMap((client) => client.auth.adminStopImpersonating({ payload: {} })),
  );

const AuthAction = Schema.Literals(["signOut", "stopImpersonating"]);
type AuthAction = typeof AuthAction.Type;
const invalidateUserButtonSession = (baseUrl?: string) =>
  Effect.all(
    [
      GetAuthSession.invalidate({ baseUrl }),
      GetAuthOrganizations.invalidate(),
      GetActiveAuthOrganization.invalidate(),
      GetAuthInvitations.invalidate(),
      GetUserButtonProjects.invalidate(),
    ],
    { discard: true },
  ).pipe(Effect.andThen(Effect.sync(notifyAuthChange)));

export class FinishUserButtonDeletion extends Command.Service<FinishUserButtonDeletion>()(
  "auth/FinishUserButtonDeletion",
  {
    args: { baseUrl: UserButtonPropsSchema.fields.baseUrl },
    success: Schema.Void,
    error: Schema.Never,
  },
) {
  static live = this.toLayer(({ baseUrl }) => invalidateUserButtonSession(baseUrl));
}

export class RunUserButtonAction extends Command.Service<RunUserButtonAction>()(
  "auth/RunUserButtonAction",
  {
    args: { action: AuthAction, baseUrl: UserButtonPropsSchema.fields.baseUrl },
    success: Schema.Void,
    error: Schema.Literal("Unavailable"),
  },
) {
  static live = this.toLayer(({ action, baseUrl }) =>
    (action === "signOut"
      ? signOutUser(baseUrl).pipe(Effect.asVoid)
      : stopUserImpersonation(baseUrl).pipe(Effect.asVoid)
    ).pipe(
      Effect.andThen(invalidateUserButtonSession(baseUrl)),
      Effect.mapError(() => "Unavailable" as const),
    ),
  );
}

export class GetUserButtonProjects extends Query.Service<GetUserButtonProjects>()(
  "auth/GetUserButtonProjects",
  {
    args: { baseUrl: UserButtonPropsSchema.fields.baseUrl, userId: Schema.String },
    success: ExtraAssociatedProjects,
    error: Schema.Literal("Unavailable"),
    persist: false,
    staleTime: "1 minute",
  },
) {
  static live = this.toLayer(({ baseUrl }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) => client.authExtra.listAssociatedProjects({ query: {} })),
      Effect.mapError(() => "Unavailable" as const),
    ),
  );
}

const Model = Schema.Struct({
  dialog: Schema.NullOr(UserButtonDialogSchema),
  menuOpen: Schema.Boolean,
  profilePending: Schema.optionalKey(Schema.Boolean),
  pendingAction: Schema.optional(AuthAction),
  failedAction: Schema.optional(AuthAction),
}).annotate({ identifier: "UserButtonModel" });
type Model = typeof Model.Type;

export const UserButtonMessage = UiSchema.TaggedEnum({
  MenuChanged: { open: Schema.Boolean },
  DataChanged: {},
  DialogRequested: { dialog: Schema.NullOr(UserButtonDialogSchema) },
  ProfilePendingChanged: { pending: Schema.Boolean },
  ActionRequested: { action: AuthAction, baseUrl: UserButtonPropsSchema.fields.baseUrl },
  ActionFailed: { action: AuthAction },
  ActionSucceeded: { action: AuthAction },
  AccountDeleted: { baseUrl: UserButtonPropsSchema.fields.baseUrl },
}).annotate({ identifier: "UserButtonMessage" });
export const UserButtonEvent = UiSchema.TaggedEnum({
  DialogChanged: { dialog: Schema.NullOr(UserButtonDialogSchema) },
  SignedOut: { href: Schema.String },
  ImpersonationStopped: {},
}).annotate({ identifier: "UserButtonEvent" });

export const userButtonOptions = {
  name: "UserButton",
  props: UserButtonPropsSchema,
  model: Model,
  message: UserButtonMessage,
  events: UserButtonEvent,
  restore: false,
} as const;

type Message = typeof UserButtonMessage.Type;
type Event = typeof UserButtonEvent.Type;
const updateUserButton: (
  $: Component.Update<Model, Message, Event, UserButtonProps>,
  message: Message,
) => Model | Component.Step<Model, Message, Event, RunUserButtonAction | FinishUserButtonDeletion> =
  Component.define(userButtonOptions).update({
    DataChanged: ($) => $.model,
    MenuChanged: ($, { open }) => ({ ...$.model, menuOpen: open }),
    ProfilePendingChanged: ($, { pending }) => ({ ...$.model, profilePending: pending }),
    DialogRequested: ($, { dialog }) => {
      const current = getUserButtonDialog($.props, $.model.dialog);
      if (current === dialog || (current === "account" && $.model.profilePending && dialog === null)) return $.model;
      return $.set({
        ...$.model,
        profilePending: false,
        ...($.props.dialog === undefined ? { dialog } : {}),
      }).emit(UserButtonEvent.DialogChanged({ dialog }));
    },
    ActionRequested: ($, { action, baseUrl }) =>
      $.model.pendingAction
        ? $.model
        : $.set({ ...$.model, pendingAction: action, failedAction: undefined }).run(
            RunUserButtonAction.make({ action, baseUrl }).pipe(
              Command.match({
                onSuccess: () => UserButtonMessage.ActionSucceeded({ action }),
                onFailure: () => UserButtonMessage.ActionFailed({ action }),
              }),
            ),
          ),
    ActionFailed: ($, { action }) => ({
      ...$.model,
      pendingAction: undefined,
      failedAction: action,
    }),
    ActionSucceeded: ($, { action }) =>
      $.set({ ...$.model, pendingAction: undefined }).emit(
        action === "signOut"
          ? UserButtonEvent.SignedOut({ href: $.props.signOutRedirect ?? "/" })
          : UserButtonEvent.ImpersonationStopped(),
      ),
    AccountDeleted: ($, { baseUrl }) =>
      $.set({ ...$.model, dialog: null })
        .emit(
          UserButtonEvent.DialogChanged({ dialog: null }),
          UserButtonEvent.SignedOut({ href: $.props.signOutRedirect ?? "/" }),
        )
        .run(
          FinishUserButtonDeletion.make({ baseUrl }).pipe(
            Command.map(() => UserButtonMessage.DataChanged()),
          ),
        ),
  });

export const userButtonBehaviours = {
  init: ({ props }: { props: UserButtonProps }): Model => ({
    dialog: props.defaultDialog ?? null,
    menuOpen: false,
  }),
  update: updateUserButton,
};

export const userButtonActionLayers = [
  RunUserButtonAction.live,
  FinishUserButtonDeletion.live,
] as const;
