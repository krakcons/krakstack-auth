import type { DataTableColDef } from "@krak-stack/registry/data-table";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { AuthInvitation } from "../../auth/schema.js";
import { normalizeOrganizationRole } from "../../roles.js";
import { DataTable } from "../appearance.js";
import { resolveKrakstackAuthLocale } from "../auth-provider/index.js";
import { useAuth } from "../auth-provider/react.js";
import { isInvitationExpired } from "../invitation-expiration.js";
import { pendingInvitations } from "../organization-switcher/index.js";
import { organizationSwitcherMessages } from "../organization-switcher/messages.js";
import {
  canCancelInvitation,
  invitationScope,
  OrganizationInvitationsTableMessage as Message,
  organizationInvitationsTableOptions,
  organizationInvitationsTableBehaviours,
  organizationInvitationsTableLayers,
} from "./index.js";
import type { OrganizationInvitationsTableProps } from "./schema.js";

export type { OrganizationInvitationsTableProps } from "./schema.js";

export type OrganizationInvitationsTableReactProps =
  OrganizationInvitationsTableProps & {
    onCancelInvitation?: (invitation: AuthInvitation) => void;
  };

export const OrganizationInvitationsTable = (
  props: OrganizationInvitationsTableReactProps = {},
) => {
  const auth = useAuth();
  const locale = resolveKrakstackAuthLocale(useKrakstackLocale(props.locale));
  const scope = invitationScope(
    props,
    auth
      ? {
          baseUrl: auth.baseUrl,
          session: AsyncResult.getOrElse(auth.sessionResult, () => null),
          organization: AsyncResult.getOrElse(
            auth.model.activeOrganization,
            () => null,
          ),
        }
      : undefined,
  );
  if (!scope) return null;
  return (
    <InvitationList
      key={JSON.stringify([scope.baseUrl, scope.organizationId, scope.userId])}
      {...props}
      {...scope}
      locale={locale}
    />
  );
};

const InvitationTableModel = React.component(
  organizationInvitationsTableOptions,
)
  .make(organizationInvitationsTableBehaviours)
  .pipe(Component.provide(organizationInvitationsTableLayers));

const InvitationList = ({
  onCancelInvitation,
  ...props
}: OrganizationInvitationsTableReactProps &
  NonNullable<ReturnType<typeof invitationScope>> & {
    locale: "en" | "fr";
  }) => {
  const {
    organizationId,
    organizationSlug,
    canManageMembers,
    locale,
    messages,
    pending,
  } = props;
  const { model, queries, send } = React.useView(InvitationTableModel, props, {
    onEmit: ({ invitationId }) => {
      const invitation = AsyncResult.getOrElse(
        queries?.invitations ?? AsyncResult.initial(),
        () => [],
      ).find(({ id }) => id === invitationId);
      if (invitation) onCancelInvitation?.(invitation);
    },
  });
  const invitations = queries?.invitations ?? AsyncResult.initial();

  const labels = organizationSwitcherMessages(messages, locale);
  const rows = pendingInvitations(
    AsyncResult.getOrElse(invitations, () => []),
  ).filter((invitation) => invitation.organizationId === organizationId);
  const now = Math.max(model.now, Date.now());
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const columns: DataTableColDef<AuthInvitation>[] = [
    { field: "email", headerName: labels.organization_member_email },
    {
      field: "role",
      headerName: labels.organization_member_role,
      cellRenderer: ({ data }) => (
        <Badge variant="secondary">
          {labels[`organization_role_${normalizeOrganizationRole(data.role)}`]}
        </Badge>
      ),
    },
    {
      field: "status",
      headerName: labels.organization_invitation_status,
      cellRenderer: ({ data }) => {
        const expired = isInvitationExpired(data, now);
        return (
          <Badge variant={expired ? "destructive" : "default"}>
            {expired
              ? labels.organization_invitation_status_expired
              : labels.organization_invitation_status_pending}
          </Badge>
        );
      },
    },
    {
      field: "expiresAt",
      headerName: labels.organization_invitation_expires,
      cellRenderer: ({ data }) => date.format(data.expiresAt),
    },
  ];
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div>
        <h3 className="font-medium">
          {labels.organization_invitations_heading}
        </h3>
        <p className="text-muted-foreground text-sm">
          {labels.organization_invitations_description}
        </p>
      </div>
      {AsyncResult.isFailure(invitations) && (
        <p role="alert" className="text-destructive text-sm">
          {labels.organization_invitations_load_error}
        </p>
      )}
      <div className="-m-1 min-w-0 overflow-x-auto p-1">
        <DataTable
          columnDefs={columns}
          getRowId={(invitation) => invitation.id}
          rowData={rows}
          features={{
            export: { baseName: `${organizationSlug}-invitations` },
            gallery: false,
            rowActions: {
              items: onCancelInvitation
                ? [
                    {
                      name: labels.organization_invitation_cancel,
                      icon: <Trash2 />,
                      variant: "destructive",
                      visible: (invitation) =>
                        !pending &&
                        canCancelInvitation(
                          invitation,
                          organizationId,
                          canManageMembers,
                          now,
                        ),
                      onClick: (invitation) =>
                        send(
                          Message.CancelRequested({
                            invitationId: invitation.id,
                          }),
                        ),
                    },
                  ]
                : [],
            },
          }}
          status={{
            empty: labels.organization_invitations_empty,
            loading: AsyncResult.isInitial(invitations),
          }}
        />
      </div>
    </section>
  );
};
