import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { LogOut, PencilIcon, Trash2 } from "lucide-react";
import type { AuthMember } from "../../auth/schema.js";
import { useAuth } from "../auth-provider/react.js";
import { MembersTable } from "../members-table/react.js";
import { organizationSwitcherMessages } from "../organization-switcher/messages.js";
import {
  memberTableScope,
  organizationMemberRows,
  organizationMemberTableCopy,
  organizationMembersTableBehaviours,
  organizationMembersTableLayers,
  organizationMembersTableOptions,
} from "./index.js";
import type { OrganizationMembersTableProps, ScopedMembersTableProps } from "./schema.js";

export type { OrganizationMembersTableProps } from "./schema.js";

type ReactProps = OrganizationMembersTableProps & {
  onEditRoles?: (member: AuthMember) => void;
  onLeave?: () => void;
  onRemove?: (member: AuthMember) => void;
};

const MembersTableModel = React.component(organizationMembersTableOptions)
  .make(organizationMembersTableBehaviours)
  .pipe(Component.provide(organizationMembersTableLayers));

export const OrganizationMembersTable = (props: ReactProps = {}) => {
  const auth = useAuth();
  const locale = useKrakstackLocale(props.locale);
  const scope = memberTableScope(
    props,
    auth
      ? {
          baseUrl: auth.baseUrl,
          session: AsyncResult.getOrElse(auth.sessionResult, () => null),
          organization: AsyncResult.getOrElse(auth.model.activeOrganization, () => null),
        }
      : undefined,
  );
  const { organizationId, baseUrl, currentUserId } = scope;
  if (!organizationId) return null;
  return (
    <MemberList
      key={JSON.stringify([baseUrl, organizationId, currentUserId])}
      {...props}
      {...scope}
      organizationId={organizationId}
      organizationSlug={scope.organizationSlug ?? organizationId}
      locale={locale}
    />
  );
};

const MemberList = ({
  onEditRoles,
  onLeave,
  onRemove,
  ...props
}: ReactProps & ScopedMembersTableProps) => {
  const { organizationSlug, locale, messages, pending } = props;
  const { queries } = React.useView(MembersTableModel, props);
  const members = queries?.members ?? AsyncResult.initial();

  const language = locale?.toLowerCase().split("-")[0] === "fr" ? "fr" : "en";
  const m = organizationSwitcherMessages(messages, language);
  const rows = AsyncResult.getOrElse(members, () => ({ members: [], total: 0 })).members;
  const copy = organizationMemberTableCopy(m);
  const actions = copy.actions.filter(({ id }) =>
    id === "roles" ? onEditRoles : id === "leave" ? onLeave : onRemove,
  );
  return (
    <MembersTable
      {...copy}
      actions={actions}
      actionIcons={{ roles: <PencilIcon />, leave: <LogOut />, remove: <Trash2 /> }}
      members={organizationMemberRows(rows, props, m)}
      exportName={`${organizationSlug}-members`}
      locale={language}
      pending={pending}
      loading={AsyncResult.isInitial(members)}
      error={AsyncResult.isFailure(members) ? m.organization_members_load_error : undefined}
      onAction={({ actionId, memberId }) => {
        const member = rows.find(({ id }) => id === memberId);
        if (!member) return;
        if (actionId === "roles") onEditRoles?.(member);
        if (actionId === "leave") onLeave?.();
        if (actionId === "remove") onRemove?.(member);
      }}
    />
  );
};
