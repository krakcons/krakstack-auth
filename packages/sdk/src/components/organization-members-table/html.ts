import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import {
  AuthProviderState,
  resolveKrakstackAuthLocale,
  type AuthProviderSharedState,
} from "../auth-provider/index.js";
import { MembersTable } from "../members-table/html.js";
import { organizationSwitcherMessages } from "../organization-switcher/messages.js";
import {
  memberTableScope,
  organizationMemberRows,
  organizationMembersTableBehaviours,
  organizationMembersTableLayers,
  organizationMembersTableOptions,
  organizationMemberTableCopy,
} from "./index.js";
import {
  OrganizationMembersTableEvent,
  OrganizationMembersTableMessage as Message,
  OrganizationMembersTablePropsSchema,
  type OrganizationMembersTableProps,
} from "./schema.js";

export type { OrganizationMembersTableProps } from "./schema.js";
export { OrganizationMembersTableEvent } from "./schema.js";

const organizationContext = (
  props: OrganizationMembersTableProps,
  auth?: AuthProviderSharedState,
) =>
  memberTableScope(
    props,
    auth
      ? {
          baseUrl: auth.baseUrl,
          session: AsyncResult.getOrElse(AsyncResult.map(auth.session, Redacted.value), () => null),
          organization: AsyncResult.getOrElse(auth.activeOrganization, () => null),
        }
      : undefined,
  );

const ScopedMembersTable = Html.component(organizationMembersTableOptions)
  .make({
    ...organizationMembersTableBehaviours,
    view: (h) => {
      const { organizationId, organizationSlug, pending } = h.props;
      const locale = resolveKrakstackAuthLocale(h.props.locale);
      const m = organizationSwitcherMessages(h.props.messages, locale);
      const result = h.queries.members;
      const members = AsyncResult.getOrElse(result, () => null)?.members ?? [];
      return MembersTable(h, {
        props: {
          ...organizationMemberTableCopy(m),
          members: organizationMemberRows(members, h.props, m),
          exportName: `${organizationSlug}-members`,
          locale,
          pending,
          loading: AsyncResult.isInitial(result),
          error: AsyncResult.isFailure(result) ? m.organization_members_load_error : undefined,
        },
        onEmit: ({ memberId, actionId }) => {
          const target = { organizationId, memberId };
          const event =
            actionId === "roles"
              ? OrganizationMembersTableEvent.EditRoles(target)
              : actionId === "leave"
                ? OrganizationMembersTableEvent.Leave(target)
                : actionId === "remove"
                  ? OrganizationMembersTableEvent.Remove(target)
                  : undefined;
          if (event) return Message.ActionRequested({ event });
        },
      });
    },
  })
  .pipe(Component.provide(organizationMembersTableLayers));

export const OrganizationMembersTable = Html.component({
  name: "OrganizationMembersTable",
  props: OrganizationMembersTablePropsSchema,
  model: Schema.Null,
  message: OrganizationMembersTableEvent,
  events: OrganizationMembersTableEvent,
  restore: false,
  reads: {
    auth: { owner: AuthProviderState, optional: true },
    locale: krakstackLocaleRead,
  },
}).make({
  init: () => null,
  update: ($, event) => $.emit(event),
  view: (h) => {
    const scope = organizationContext(h.props, h.reads.auth);
    const { baseUrl, organizationId, currentUserId } = scope;
    if (!organizationId) return h.div;
    return ScopedMembersTable(h, {
      key: JSON.stringify([baseUrl, organizationId, currentUserId]),
      props: {
        ...h.props,
        ...scope,
        organizationId,
        organizationSlug: scope.organizationSlug ?? organizationId,
        locale: h.props.locale ?? h.reads.locale?.locale,
      },
      onEmit: (event) => event,
    });
  },
});
