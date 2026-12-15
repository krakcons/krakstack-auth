import { Query, type QueryType } from "@krak-stack/registry/query";
import { Effect, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, Query as UiQuery, UiSchema } from "effect/ui";
import { PaginatedAdminUsers, type AdminUser } from "../../admin/schema.js";
import {
  adminUserBanFormLabels,
  canRunAdminUserBanAction,
} from "../admin-user-ban-form/index.js";
import {
  AdminUserBanSelection,
  AdminUserBanTarget,
} from "../admin-user-ban-form/schema.js";
import { authHttpClient } from "../auth-client-api.js";
import { reloadAfterImpersonation } from "../auth-provider/events.js";
import {
  AdminUserAction,
  AdminUsersFamilyKey,
  AdminUsersTablePropsSchema,
  type AdminUsersTableProps,
} from "./schema.js";

const defaultMessages = {
  en: {
    admin_action_impersonate: "Impersonate",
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
    admin_error_impersonate: "Unable to impersonate user.",
    admin_status_active: "Active",
    admin_status_banned: "Banned",
    admin_table: "Users",
    user_role_default: "user",
  },
  fr: {
    admin_action_impersonate: "Emprunter l'identité",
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
    admin_error_impersonate:
      "Impossible d'emprunter l'identité de l'utilisateur.",
    admin_status_active: "Actif",
    admin_status_banned: "Banni",
    admin_table: "Utilisateurs",
    user_role_default: "utilisateur",
  },
} as const;

export const adminUsersLabels = (
  locale = "en",
  messages?: AdminUsersTableProps["messages"],
) => {
  const { ban, unban } = adminUserBanFormLabels(locale);
  const defaults = defaultMessages[
    locale.toLowerCase().split("-")[0] === "fr" ? "fr" : "en"
  ];
  return {
    ...defaults,
    admin_action_impersonate:
      messages?.admin_action_impersonate ?? defaults.admin_action_impersonate,
    admin_action_ban: ban.submit,
    admin_action_unban: unban.submit,
  };
};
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
) =>
  action === "impersonate"
    ? !user.banned
    : canRunAdminUserBanAction(action, user);

export const adminUsersFamilyKey = (
  search: QueryType,
  projectId: string | null | undefined,
  reloadKey: number,
) =>
  JSON.stringify({
    query: projectId ? { ...search, projectId } : search,
    reloadKey,
  });

export const initialAdminUsersSearch = Schema.decodeSync(Query)({});

export class ListAdminUsers extends UiQuery.Service<ListAdminUsers>()(
  "auth/ListAdminUsers",
  {
    args: {
      baseUrl: AdminUsersTablePropsSchema.fields.baseUrl,
      key: Schema.String,
    },
    success: PaginatedAdminUsers,
    error: Schema.Defect(),
    persist: false,
    staleTime: "1 minute",
  },
) {
  static live = this.toLayer(({ baseUrl, key }) =>
    Schema.decodeEffect(AdminUsersFamilyKey)(key).pipe(
      Effect.flatMap(({ query }) =>
        authHttpClient(baseUrl).pipe(Effect.flatMap((client) => client.admin.listUsers({ query }))),
      ),
    ),
  );
}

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

export const AdminUsersTableMessage = UiSchema.TaggedEnum({
  SearchChanged: { search: Schema.toType(Query) },
  RefreshRequested: {},
  ActionRequested: { action: AdminUserAction, user: AdminUserBanTarget },
  BanFormClosed: {},
  BanFormSaved: {},
  ImpersonationSucceeded: {},
  ImpersonationFailed: { error: Schema.String },
}).annotate({ identifier: "AdminUsersTableMessage" });

export const AdminUsersTableEvents = UiSchema.TaggedEnum({
  SearchChanged: { search: Schema.toType(Query) },
}).annotate({ identifier: "AdminUsersTableEvents" });

const Message = AdminUsersTableMessage;

export class ImpersonateAdminUser extends Command.Service<ImpersonateAdminUser>()(
  "auth/ImpersonateAdminUser",
  {
    args: {
      baseUrl: AdminUsersTablePropsSchema.fields.baseUrl,
      userId: Schema.String,
    },
    success: Message,
  },
) {
  static live = this.toLayer(({ baseUrl, userId }) =>
    Effect.gen(function* () {
      const client = yield* authHttpClient(baseUrl);
      yield* client.auth.adminImpersonateUser({ payload: { userId } });
      yield* Effect.sync(reloadAfterImpersonation);
    }).pipe(
      Effect.match({
        onSuccess: () => Message.ImpersonationSucceeded(),
        onFailure: (cause) =>
          Message.ImpersonationFailed({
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
    banSelection: Schema.NullOr(AdminUserBanSelection),
    impersonating: Schema.Boolean,
    impersonationError: Schema.NullOr(Schema.String),
  }).annotate({ identifier: "AdminUsersTableModel" }),
  message: Message,
  events: AdminUsersTableEvents,
  queries: {
    users: {
      query: ListAdminUsers,
      args: ({ props, model }: {
        props: typeof AdminUsersTablePropsSchema.Type;
        model: { search: QueryType; refreshKey: number };
      }) => ({
        baseUrl: props.baseUrl,
        key: adminUsersFamilyKey(props.search ?? model.search, props.projectId, (props.reloadKey ?? 0) + model.refreshKey),
      }),
      restore: false,
    },
  },
  restore: false,
} as const;

type Model = typeof adminUsersTableOptions.model.Type;
type Props = typeof adminUsersTableOptions.props.Type;
type Msg = typeof Message.Type;
type Events = typeof AdminUsersTableEvents.Type;

const update: (
  $: Component.Update<Model, Msg, Events, Props, { users: Component.QueryOne<typeof ListAdminUsers> }>,
  message: Msg,
) => Model | Component.Step<Model, Msg, Events, ImpersonateAdminUser> =
  Component.define(adminUsersTableOptions).update({
    SearchChanged: ($, { search }) =>
      ($.props.search === undefined
        ? $.evolve({ search })
        : $.set($.model)
      ).emit(AdminUsersTableEvents.SearchChanged({ search })),
    RefreshRequested: ($) => $.evolve({ refreshKey: $.model.refreshKey + 1 }),
    ActionRequested: ($, { action, user }) => {
      if (
        $.model.impersonating ||
        $.model.banSelection ||
        !canRunAdminUserAction(action, user)
      ) {
        return $.model;
      }
      return action === "impersonate"
        ? $.evolve({ impersonating: true, impersonationError: null }).run(
            ImpersonateAdminUser.make({
              baseUrl: $.props.baseUrl,
              userId: user.id,
            }),
          )
        : $.evolve({ banSelection: { action, user } });
    },
    BanFormClosed: ($) => $.evolve({ banSelection: null }),
    BanFormSaved: ($) =>
      $.model.banSelection === null
        ? $.model
        : $.evolve({ banSelection: null, refreshKey: $.model.refreshKey + 1 }),
    ImpersonationSucceeded: ($) => $.evolve({ impersonating: false }),
    ImpersonationFailed: ($, { error }) =>
      $.evolve({ impersonating: false, impersonationError: error }),
  });

export const adminUsersTableBehaviours = {
  init: (): Model => ({
    search: initialAdminUsersSearch,
    refreshKey: 0,
    banSelection: null,
    impersonating: false,
    impersonationError: null,
  }),
  update,
};

export const adminUsersTableLayers = [ListAdminUsers.live, ImpersonateAdminUser.live] as const;
