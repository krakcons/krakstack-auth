import { Cause, Effect, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, Query as UiQuery } from "effect/ui";
import { Query, type QueryType } from "@krak-stack/registry/query";
import {
  type AdminOrganization,
  PaginatedAdminOrganizations,
} from "../../admin/schema.js";
import { normalizeOrganizationRoles } from "../../roles.js";
import { authHttpClient } from "../auth-client-api.js";
import {
  notifyAuthChange,
  reloadAfterImpersonation,
} from "../auth-provider/events.js";
import { deletionControlsEnabled } from "../deletion-visibility.js";
import { assetUrl, organizationBranding } from "../utils.js";
import {
  AdminOrganizationsEvent,
  AdminOrganizationsFamilyKey,
  AdminOrganizationsMessage as Message,
  AdminOrganizationsModel,
  AdminOrganizationsModelProps,
  OrganizationMemberAction,
  type AdminOrganizationsMessageOverrides,
} from "./schema.js";

const defaultMessages = {
  en: {
    admin_column_created: "Created",
    admin_column_id: "ID",
    admin_column_members: "Members",
    admin_column_organization: "Organization",
    admin_column_projects: "Projects",
    organization_action_delete: "Delete organization",
    organization_action_edit: "Edit organization",
    organization_delete_cancel: "Cancel",
    organization_delete_confirm: "Delete",
    organization_delete_description:
      "Are you sure you want to delete {name}? This action cannot be undone.",
    organization_delete_error: "Unable to delete organization.",
    organization_delete_title: "Delete organization",
    organization_fetch_error: "Unable to load organizations.",
    organization_impersonate_member: "Impersonate",
    organization_impersonate_member_as_organization:
      "Impersonate (as organization)",
    organization_impersonate_member_as_organization_error:
      "Unable to impersonate the member as this organization.",
    organization_impersonate_member_error:
      "Unable to impersonate the member and activate this organization.",
    organization_role_admin: "Admin",
    organization_role_member: "Member",
    organization_role_owner: "Owner",
    organization_role_support: "Support",
    organization_type: "Type",
    organization_type_personal: "Personal",
    organization_type_standard: "Organization",
  },
  fr: {
    admin_column_created: "Créé",
    admin_column_id: "ID",
    admin_column_members: "Membres",
    admin_column_organization: "Organisation",
    admin_column_projects: "Projets",
    organization_action_delete: "Supprimer l'organisation",
    organization_action_edit: "Modifier l'organisation",
    organization_delete_cancel: "Annuler",
    organization_delete_confirm: "Supprimer",
    organization_delete_description:
      "Êtes-vous sûr de vouloir supprimer {name} ? Cette action est irréversible.",
    organization_delete_error: "Impossible de supprimer l'organisation.",
    organization_delete_title: "Supprimer l'organisation",
    organization_fetch_error: "Impossible de charger les organisations.",
    organization_impersonate_member: "Emprunter l’identité",
    organization_impersonate_member_as_organization:
      "Emprunter l’identité (en tant qu’organisation)",
    organization_impersonate_member_as_organization_error:
      "Impossible d’emprunter l’identité du membre en tant que cette organisation.",
    organization_impersonate_member_error:
      "Impossible d’emprunter l’identité du membre et d’activer cette organisation.",
    organization_role_admin: "Admin",
    organization_role_member: "Membre",
    organization_role_owner: "Propriétaire",
    organization_role_support: "Support",
    organization_type: "Type",
    organization_type_personal: "Personnelle",
    organization_type_standard: "Organisation",
  },
} satisfies Record<
  "en" | "fr",
  Record<keyof AdminOrganizationsMessageOverrides, string>
>;

export const adminOrganizationsMessages = (
  locale?: string,
  overrides?: AdminOrganizationsMessageOverrides,
) => ({
  ...defaultMessages[
    locale?.toLowerCase().split("-")[0] === "fr" ? "fr" : "en"
  ],
  ...overrides,
});
export type AdminOrganizationsMessages = ReturnType<
  typeof adminOrganizationsMessages
>;

export const organizationType = (row: AdminOrganization) =>
  row.userId ? "personal" : "standard";

export const canDeleteOrganization = (
  row: AdminOrganization,
  enabled = deletionControlsEnabled,
) => enabled && !row.userId;

export const organizationTypeOptions = (m: AdminOrganizationsMessages) => [
  { value: "personal", label: m.organization_type_personal },
  { value: "standard", label: m.organization_type_standard },
];

export const memberItems = (
  row: AdminOrganization,
  m: AdminOrganizationsMessages,
  baseUrl?: string,
) =>
  (row.memberPreviews ?? []).map((member) => ({
    value: member.id,
    label: `${normalizeOrganizationRoles(member.role)
      .map((role) => m[`organization_role_${role}`])
      .join(", ")} — ${member.name}`,
    imageSrc: assetUrl(member.image, baseUrl),
  }));

export const organizationDisplay = (
  row: AdminOrganization,
  locale: "en" | "fr",
  baseUrl?: string,
) => {
  const branding = organizationBranding(row, locale);
  return {
    name: branding?.name ?? row.name,
    image: assetUrl(branding?.logo, baseUrl),
  };
};

export const organizationDeleteDescription = (
  row: AdminOrganization,
  m: AdminOrganizationsMessages,
) => m.organization_delete_description.replace("{name}", () => row.name);

export const organizationTableResult = (
  result: AsyncResult.AsyncResult<
    typeof PaginatedAdminOrganizations.Type,
    unknown
  >,
  m: AdminOrganizationsMessages,
) =>
  AsyncResult.match(result, {
    onInitial: () => ({
      organizations: [],
      total: 0,
      error: "",
      isLoading: true,
    }),
    onFailure: () => ({
      organizations: [],
      total: 0,
      error: m.organization_fetch_error,
      isLoading: false,
    }),
    onSuccess: ({ value }) => ({
      organizations: Array.from(value.data),
      total: value.meta.total,
      error: "",
      isLoading: false,
    }),
  });

const defaultSearch = Schema.decodeSync(Query)({});
type Model = typeof AdminOrganizationsModel.Type;
type Props = typeof AdminOrganizationsModelProps.Type;

export const organizationSearch = (model: Model, search?: QueryType) =>
  search ?? model.search;

export const organizationRequestKey = (
  model: Model,
  {
    baseUrl,
    projectId,
    reloadKey = 0,
    search,
  }: Props & { projectId?: string | null | undefined },
) => {
  const query = organizationSearch(model, search);
  return Schema.encodeSync(AdminOrganizationsFamilyKey)({
    baseUrl,
    query: projectId ? { ...query, projectId } : query,
    reloadKey,
    refreshKey: model.refreshKey,
  });
};

export class ListAdminOrganizations extends UiQuery.Service<ListAdminOrganizations>()(
  "auth/ListAdminOrganizations",
  { args: { key: Schema.String }, success: PaginatedAdminOrganizations, error: Schema.Defect(), persist: false, staleTime: "1 minute" },
) {
  static live = this.toLayer(({ key }) =>
    Schema.decodeEffect(AdminOrganizationsFamilyKey)(key).pipe(
      Effect.flatMap(({ baseUrl, query }) =>
        authHttpClient(baseUrl).pipe(Effect.flatMap((client) => client.admin.listOrganizations({ query }))),
      ),
    ),
  );
}

const ImpersonationArgs = {
  baseUrl: AdminOrganizationsModelProps.fields.baseUrl,
  actorUserId: AdminOrganizationsModelProps.fields.actorUserId,
  organizationId: Schema.String,
  memberId: Schema.String,
  action: OrganizationMemberAction,
};

export class ImpersonateOrganizationMember extends Command.Service<ImpersonateOrganizationMember>()(
  "auth/ImpersonateOrganizationMember",
  { args: ImpersonationArgs, success: Message },
) {
  static live = this.toLayer(
    ({ baseUrl, actorUserId, organizationId, memberId, action }) => {
      const request = Effect.gen(function* () {
        const client = yield* authHttpClient(baseUrl);
        if (action === "impersonate-as-organization") {
          if (!actorUserId) return false;
          yield* client.auth.organizationImpersonateUser({
            payload: { actorUserId, organizationId, targetUserId: memberId },
          });
        } else {
          yield* client.auth.adminImpersonateUser({
            payload: { userId: memberId },
          });
          yield* client.auth
            .organizationSetActive({ payload: { organizationId } })
            .pipe(
              Effect.tapError(() =>
                client.auth
                  .adminStopImpersonating({ payload: {} })
                  .pipe(Effect.tap(() => Effect.sync(notifyAuthChange))),
              ),
            );
        }
        yield* Effect.sync(reloadAfterImpersonation);
        return true;
      });
      return request.pipe(
        Effect.matchCause({
          onFailure: () =>
            Message.ImpersonationFinished({ action, success: false }),
          onSuccess: (success) =>
            Message.ImpersonationFinished({ action, success }),
        }),
      );
    },
  );
}

export class DeleteAdminOrganization extends Command.Service<DeleteAdminOrganization>()(
  "auth/DeleteAdminOrganization",
  {
    args: {
      baseUrl: AdminOrganizationsModelProps.fields.baseUrl,
      id: Schema.String,
    },
    success: Message,
  },
) {
  static live = this.toLayer(({ baseUrl, id }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.admin.deleteOrganization({ params: { id } }),
      ),
      Effect.matchCause({
        onSuccess: () => Message.DeleteFinished({ success: true }),
        onFailure: (cause) => {
          const error = Cause.squash(cause);
          return Message.DeleteFinished({
            success: false,
            error: error instanceof Error ? error.message : undefined,
          });
        },
      }),
    ),
  );
}

export const adminOrganizationsOptions = {
  name: "AdminOrganizationsTable",
  props: AdminOrganizationsModelProps,
  model: AdminOrganizationsModel,
  message: Message,
  events: AdminOrganizationsEvent,
  queries: {
    organizations: {
      query: ListAdminOrganizations,
      args: ({ model, props }: { model: Model; props: Props }) => ({ key: organizationRequestKey(model, props) }),
      restore: false,
    },
  },
  restore: false,
} as const;

type Msg = typeof Message.Type;
type Event = typeof AdminOrganizationsEvent.Type;
type Commands = ImpersonateOrganizationMember | DeleteAdminOrganization;
const update: (
  context: Component.Update<Model, Msg, Event, Props, { organizations: Component.QueryOne<typeof ListAdminOrganizations> }>,
  message: Msg,
) => Model | Component.Step<Model, Msg, Event, Commands> = Component.define(
  adminOrganizationsOptions,
).update({
  SearchChanged: ($, { search }) =>
    ($.props.search ? $ : $.evolve({ search })).emit(
      AdminOrganizationsEvent.SearchChanged({ search }),
    ),
  Refreshed: ($) => $.evolve({ refreshKey: $.model.refreshKey + 1 }),
  EditRequested: ($, { organization }) => $.evolve({ editing: organization }),
  EditClosed: ($) => $.evolve({ editing: undefined }),
  EditSaved: ($) =>
    $.evolve({ editing: undefined, refreshKey: $.model.refreshKey + 1 }),
  DeleteRequested: ($, { organization }) =>
    canDeleteOrganization(organization) && !$.model.deletePending
      ? $.evolve({ deleting: organization, deleteError: undefined })
      : $.model,
  DeleteClosed: ($) =>
    $.model.deletePending ? $.model : $.evolve({ deleting: undefined }),
  DeleteConfirmed: ($) => {
    const { deleting, deletePending } = $.model;
    return deleting && !deletePending && canDeleteOrganization(deleting)
      ? $.evolve({ deletePending: true, deleteError: undefined }).run(
          DeleteAdminOrganization.make({
            id: deleting.id,
            baseUrl: $.props.baseUrl,
          }),
        )
      : $.model;
  },
  DeleteFinished: ($, { success, error }) =>
    !$.model.deletePending
      ? $.model
      : success
        ? $.evolve({
            deletePending: false,
            deleting: undefined,
            refreshKey: $.model.refreshKey + 1,
          })
        : $.evolve({ deletePending: false, deleteError: error ?? "" }),
  MemberActionRequested: ($, { action, organizationId, memberId }) =>
    $.model.impersonationPending ||
    !memberId ||
    (action === "impersonate-as-organization" && !$.props.actorUserId)
      ? $.model
      : $.evolve({
          impersonationPending: true,
          impersonationErrors: $.model.impersonationErrors.filter(
            (error) => error !== action,
          ),
        }).run(
          ImpersonateOrganizationMember.make({
            action,
            organizationId,
            memberId,
            baseUrl: $.props.baseUrl,
            actorUserId: $.props.actorUserId,
          }),
        ),
  ImpersonationFinished: ($, { action, success }) =>
    $.evolve({
      impersonationPending: false,
      impersonationErrors: success
        ? $.model.impersonationErrors
        : [...$.model.impersonationErrors, action],
    }),
});

const initialOrganizationTable = (): Model => ({
  search: defaultSearch,
  refreshKey: 0,
  deletePending: false,
  impersonationPending: false,
  impersonationErrors: [],
});

export const adminOrganizationsBehaviours = {
  init: initialOrganizationTable,
  update,
};

export const adminOrganizationsLayers = [
  ListAdminOrganizations.live,
  DeleteAdminOrganization.live,
  ImpersonateOrganizationMember.live,
];
