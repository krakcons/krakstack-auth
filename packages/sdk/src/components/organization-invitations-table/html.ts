import { DataTable as RegistryDataTable } from "@krak-stack/registry/data-table/html";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { normalizeOrganizationRole } from "../../roles.js";
import {
  AuthProviderState,
  resolveKrakstackAuthLocale,
  type AuthProviderSharedState,
} from "../auth-provider/index.js";
import { isInvitationExpired } from "../invitation-expiration.js";
import { pendingInvitations } from "../organization-switcher/index.js";
import { organizationSwitcherMessages } from "../organization-switcher/messages.js";
import {
  canCancelInvitation,
  invitationScope,
  OrganizationInvitationsTableEvent,
  OrganizationInvitationsTableMessage as Message,
  organizationInvitationsTableOptions,
  organizationInvitationsTableBehaviours,
  organizationInvitationsTableLayers,
} from "./index.js";
import {
  OrganizationInvitationsTablePropsSchema,
  type OrganizationInvitationsTableProps,
} from "./schema.js";

export { OrganizationInvitationsTableEvent } from "./index.js";
export type { OrganizationInvitationsTableProps } from "./schema.js";

// The registry table provides its own commands.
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

const currentScope = ({
  props,
  reads: { auth },
}: {
  props: OrganizationInvitationsTableProps;
  reads: { auth?: AuthProviderSharedState };
}) =>
  invitationScope(
    props,
    auth
      ? {
          baseUrl: auth.baseUrl,
          session:
            auth.enabled === false || auth.loadSession === false
              ? null
              : AsyncResult.getOrElse(
                  AsyncResult.map(auth.session, Redacted.value),
                  () => null,
                ),
          organization: AsyncResult.getOrElse(
            auth.activeOrganization,
            () => null,
          ),
        }
      : undefined,
  );

const ScopedInvitationsTable = Html.component(
  organizationInvitationsTableOptions,
)
  .make({
    ...organizationInvitationsTableBehaviours,
    view: (h, model) => {
      const {
        organizationId,
        organizationSlug,
        canManageMembers,
        pending,
        messages,
      } = h.props;
      const locale = resolveKrakstackAuthLocale(h.props.locale);
      const labels = organizationSwitcherMessages(messages, locale);
      const invitations = pendingInvitations(
        AsyncResult.getOrElse(h.queries.invitations, () => []),
      ).filter((invitation) => invitation.organizationId === organizationId);
      const now = Math.max(model.now, Date.now());
      return h.section.class("flex min-w-0 flex-col gap-3").children(
        h.div.children(
          h.h3
            .class("font-medium")
            .children(labels.organization_invitations_heading),
          h.p
            .class("text-muted-foreground text-sm")
            .children(labels.organization_invitations_description),
        ),
        DataTable(h, {
          props: {
            label: labels.organization_invitations_heading,
            locale,
            columnDefs: [
              {
                id: "email",
                type: "text",
                headerName: labels.organization_member_email,
              },
              {
                id: "role",
                type: "text",
                display: "badge",
                headerName: labels.organization_member_role,
              },
              {
                id: "status",
                type: "text",
                display: "badge",
                headerName: labels.organization_invitation_status,
                typeOptions: {
                  options: [
                    {
                      value: labels.organization_invitation_status_pending,
                      variant: "default",
                    },
                    {
                      value: labels.organization_invitation_status_expired,
                      variant: "destructive",
                    },
                  ],
                },
              },
              {
                id: "expires",
                type: "date",
                headerName: labels.organization_invitation_expires,
              },
            ],
            rowData: invitations.map((invitation) => ({
              id: invitation.id,
              label: invitation.email,
              cells: {
                email: invitation.email,
                role: labels[
                  `organization_role_${normalizeOrganizationRole(invitation.role)}`
                ],
                status: isInvitationExpired(invitation, now)
                  ? labels.organization_invitation_status_expired
                  : labels.organization_invitation_status_pending,
                expires: invitation.expiresAt.toISOString(),
              },
              actions: canCancelInvitation(
                invitation,
                organizationId,
                canManageMembers,
                now,
              )
                ? [
                    {
                      id: "cancel",
                      name: labels.organization_invitation_cancel,
                      variant: "destructive",
                      disabled: pending,
                    },
                  ]
                : [],
            })),
            features: {
              export: { baseName: `${organizationSlug}-invitations` },
            },
            status: {
              empty: labels.organization_invitations_empty,
              loading: AsyncResult.isInitial(h.queries.invitations),
              error: AsyncResult.isFailure(h.queries.invitations)
                ? labels.organization_invitations_load_error
                : undefined,
            },
          },
          onEmit: (event) => {
            if (
              pending ||
              event._tag !== "RowActionRequested" ||
              event.actionId !== "cancel"
            )
              return;
            return Message.CancelRequested({ invitationId: event.rowId });
          },
        }),
      );
    },
  })
  .pipe(Component.provide(organizationInvitationsTableLayers));

export const OrganizationInvitationsTable = Html.component({
  name: "OrganizationInvitationsTable",
  props: OrganizationInvitationsTablePropsSchema,
  model: Schema.Null,
  message: OrganizationInvitationsTableEvent,
  events: OrganizationInvitationsTableEvent,
  restore: false,
  reads: {
    auth: { owner: AuthProviderState, optional: true },
    localeConfig: krakstackLocaleRead,
  },
}).make({
  init: () => null,
  update: ($, event) => $.emit(event),
  view: (h) => {
    const scope = currentScope(h);
    if (!scope) return h.div.children();
    return ScopedInvitationsTable(h, {
      key: JSON.stringify([scope.baseUrl, scope.organizationId, scope.userId]),
      props: {
        ...h.props,
        ...scope,
        locale: h.props.locale ?? h.reads.localeConfig?.locale,
      },
      onEmit: (event) => event,
    });
  },
});
