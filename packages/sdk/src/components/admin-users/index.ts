import { Query, type QueryType } from "@krak-stack/registry/query";
import { Effect, Schema } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import { Command, Component, UiAtom, UiSchema } from "effect/ui";
import { PaginatedAdminUsers, type AdminUser } from "../../admin/schema.js";
import { authClientApi, authHttpClient } from "../auth-client-api.js";
import { reloadAfterImpersonation } from "../auth-provider/events.js";
import {
  AdminUserAction,
  AdminUserActionTarget,
  AdminUsersFamilyKey,
  AdminUsersTablePropsSchema,
} from "./schema.js";

const defaultMessages = {
  en: {
    admin_action_ban: "Ban",
    admin_action_impersonate: "Impersonate",
    admin_action_unban: "Unban",
    admin_ban_description:
      "Are you sure you want to ban {name} ({email})? They will not be able to sign in.",
    admin_ban_title: "Ban user",
    admin_column_created: "Created",
    admin_column_last_signed_in: "Last signed in",
    admin_column_organizations: "Organizations",
    admin_column_projects: "Projects",
    admin_column_role: "Role",
    admin_column_status: "Banned",
    admin_column_unverified: "Unverified",
    admin_column_user: "User",
    admin_column_verified: "Verified",
    admin_error_access_required: "Admin access is required.",
    admin_error_ban: "Unable to ban user.",
    admin_error_impersonate: "Unable to impersonate user.",
    admin_error_unban: "Unable to unban user.",
    admin_status_active: "Active",
    admin_status_banned: "Banned",
    admin_table: "Users",
    admin_unban_description:
      "Are you sure you want to unban {name} ({email})? They will be able to sign in again.",
    admin_unban_title: "Unban user",
    form_cancel: "Cancel",
    user_role_default: "user",
  },
  fr: {
    admin_action_ban: "Bannir",
    admin_action_impersonate: "Emprunter l'identité",
    admin_action_unban: "Débannir",
    admin_ban_description:
      "Êtes-vous sûr de vouloir bannir {name} ({email}) ? Il ne pourra plus se connecter.",
    admin_ban_title: "Bannir l'utilisateur",
    admin_column_created: "Créé",
    admin_column_last_signed_in: "Dernière connexion",
    admin_column_organizations: "Organisations",
    admin_column_projects: "Projets",
    admin_column_role: "Rôle",
    admin_column_status: "Banni",
    admin_column_unverified: "Non vérifié",
    admin_column_user: "Utilisateur",
    admin_column_verified: "Vérifié",
    admin_error_access_required: "Accès administrateur requis.",
    admin_error_ban: "Impossible de bannir l'utilisateur.",
    admin_error_impersonate:
      "Impossible d'emprunter l'identité de l'utilisateur.",
    admin_error_unban: "Impossible de débannir l'utilisateur.",
    admin_status_active: "Actif",
    admin_status_banned: "Banni",
    admin_table: "Utilisateurs",
    admin_unban_description:
      "Êtes-vous sûr de vouloir débannir {name} ({email}) ? Il pourra se reconnecter.",
    admin_unban_title: "Débannir l'utilisateur",
    form_cancel: "Annuler",
    user_role_default: "utilisateur",
  },
} as const;

export const adminUsersLabels = (locale = "en") =>
  defaultMessages[locale.toLowerCase().split("-")[0] === "fr" ? "fr" : "en"];
export type AdminUsersLabels = ReturnType<typeof adminUsersLabels>;

export const adminUsersColumnLabels = (m: AdminUsersLabels) => ({
  email: m.admin_column_user,
  organizations: m.admin_column_organizations,
  projects: m.admin_column_projects,
  emailVerified: m.admin_column_verified,
  role: m.admin_column_role,
  banned: m.admin_column_status,
  lastSignedIn: m.admin_column_last_signed_in,
  createdAt: m.admin_column_created,
});

export const adminUserRoles = (role: AdminUser["role"]) =>
  role ? role.split(",").map((value) => value.trim()) : [];

export const canRunAdminUserAction = (
  action: AdminUserAction,
  user: Pick<AdminUser, "banned">,
) => (action === "unban" ? !!user.banned : !user.banned);

export const adminUsersFamilyKey = (
  search: QueryType,
  projectId: string | null | undefined,
  reloadKey: number,
) =>
  JSON.stringify({
    query: projectId ? { ...search, projectId } : search,
    reloadKey,
  });

export const usersAtom = Atom.family((baseUrl?: string) =>
  Atom.family((key: string) => {
    const { query, reloadKey } = Schema.decodeSync(AdminUsersFamilyKey)(key);
    return authClientApi(baseUrl).query("admin", "listUsers", {
      query,
      timeToLive: "1 minute",
      reactivityKeys: [
        "admin-users",
        ...(query.projectId ? [`project:${query.projectId}`] : []),
      ],
      serializationKey: `admin-users:${reloadKey}:${JSON.stringify(query)}`,
    });
  }),
);

export const initialAdminUsersSearch = Schema.decodeSync(Query)({});

const Result = AsyncResult.Schema({
  success: PaginatedAdminUsers,
  error: Schema.Defect(),
});

export const AdminUsersResult = UiAtom.family(
  Atom.family(
    ({ baseUrl, key }: { baseUrl?: string | undefined; key: string }) =>
      usersAtom(baseUrl)(key),
  ),
  { name: "AdminUsersResult", schema: Result },
);

export const adminUsersResult = (
  result: AsyncResult.AsyncResult<typeof PaginatedAdminUsers.Type, unknown>,
) =>
  AsyncResult.match(result, {
    onInitial: () => ({ users: [], total: 0, loading: true, failed: false }),
    onFailure: () => ({ users: [], total: 0, loading: false, failed: true }),
    onSuccess: ({ value }) => ({
      users: Array.from(value.data),
      total: value.meta.total,
      loading: false,
      failed: false,
    }),
  });

const Confirmation = Schema.Struct({
  action: Schema.Literals(["ban", "unban"]),
  user: AdminUserActionTarget,
}).annotate({ identifier: "AdminUserConfirmation" });

export const AdminUsersTableMessage = UiSchema.TaggedEnum({
  SearchChanged: { search: Schema.toType(Query) },
  RefreshRequested: {},
  ActionRequested: { action: AdminUserAction, user: AdminUserActionTarget },
  ConfirmationDismissed: {},
  ActionConfirmed: {},
  ActionSucceeded: { action: AdminUserAction },
  ActionFailed: { action: AdminUserAction, error: Schema.String },
}).annotate({ identifier: "AdminUsersTableMessage" });

export const AdminUsersTableEvents = UiSchema.TaggedEnum({
  SearchChanged: { search: Schema.toType(Query) },
}).annotate({ identifier: "AdminUsersTableEvents" });

const Message = AdminUsersTableMessage;

export class RunAdminUserAction extends Command.Service<RunAdminUserAction>()(
  "auth/RunAdminUserAction",
  {
    args: {
      baseUrl: AdminUsersTablePropsSchema.fields.baseUrl,
      action: AdminUserAction,
      userId: Schema.String,
    },
    success: Message,
  },
) {
  static live = this.toLayer(({ baseUrl, action, userId }) =>
    Effect.gen(function* () {
      const client = yield* authHttpClient(baseUrl);
      const payload = { userId };
      switch (action) {
        case "ban":
          yield* client.auth.adminBanUser({ payload });
          break;
        case "unban":
          yield* client.auth.adminUnbanUser({ payload });
          break;
        case "impersonate":
          yield* client.auth.adminImpersonateUser({ payload });
          yield* Effect.sync(reloadAfterImpersonation);
          break;
      }
    }).pipe(
      Effect.match({
        onSuccess: () => Message.ActionSucceeded({ action }),
        onFailure: (cause) =>
          Message.ActionFailed({
            action,
            error: cause instanceof Error ? cause.message : "",
          }),
      }),
    ),
  );
}

export const adminUsersTableOptions = {
  name: "AdminUsersTable",
  props: AdminUsersTablePropsSchema,
  model: Schema.Struct({
    search: Schema.toType(Query),
    refreshKey: Schema.Finite,
    confirmation: Schema.NullOr(Confirmation),
    pending: Schema.NullOr(AdminUserAction),
    confirmationError: Schema.NullOr(Schema.String),
    impersonationError: Schema.NullOr(Schema.String),
  }).annotate({ identifier: "AdminUsersTableModel" }),
  message: Message,
  events: AdminUsersTableEvents,
  restore: false,
} as const;

type Model = typeof adminUsersTableOptions.model.Type;
type Props = typeof adminUsersTableOptions.props.Type;
type Msg = typeof Message.Type;
type Events = typeof AdminUsersTableEvents.Type;

const update: (
  $: Component.Update<Model, Msg, Events, Props>,
  message: Msg,
) => Model | Component.Step<Model, Msg, Events, RunAdminUserAction> =
  Component.define(adminUsersTableOptions).update({
    SearchChanged: ($, { search }) =>
      ($.props.search === undefined
        ? $.evolve({ search })
        : $.set($.model)
      ).emit(AdminUsersTableEvents.SearchChanged({ search })),
    RefreshRequested: ($) => $.evolve({ refreshKey: $.model.refreshKey + 1 }),
    ActionRequested: ($, { action, user }) => {
      if (
        $.model.pending ||
        $.model.confirmation ||
        !canRunAdminUserAction(action, user)
      ) {
        return $.model;
      }
      return action === "impersonate"
        ? $.evolve({ pending: action, impersonationError: null }).run(
            RunAdminUserAction.make({
              baseUrl: $.props.baseUrl,
              action,
              userId: user.id,
            }),
          )
        : $.evolve({ confirmation: { action, user }, confirmationError: null });
    },
    ConfirmationDismissed: ($) =>
      $.model.pending ? $.model : $.evolve({ confirmation: null }),
    ActionConfirmed: ($) => {
      const { confirmation, pending } = $.model;
      if (!confirmation || pending) return $.model;
      const { action, user } = confirmation;
      return $.evolve({ pending: action, confirmationError: null }).run(
        RunAdminUserAction.make({
          baseUrl: $.props.baseUrl,
          action,
          userId: user.id,
        }),
      );
    },
    ActionSucceeded: ($, { action }) =>
      $.model.pending !== action
        ? $.model
        : action === "impersonate"
          ? $.evolve({ pending: null })
          : $.evolve({
              pending: null,
              confirmation: null,
              refreshKey: $.model.refreshKey + 1,
            }),
    ActionFailed: ($, { action, error }) =>
      $.model.pending !== action
        ? $.model
        : action === "impersonate"
          ? $.evolve({ pending: null, impersonationError: error })
          : $.evolve({ pending: null, confirmationError: error }),
  });

export const adminUsersTableBehaviours = {
  init: (): Model => ({
    search: initialAdminUsersSearch,
    refreshKey: 0,
    confirmation: null,
    pending: null,
    confirmationError: null,
    impersonationError: null,
  }),
  update,
};
