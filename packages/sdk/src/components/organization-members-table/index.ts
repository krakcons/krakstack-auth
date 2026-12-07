import type { AuthMember, FullAuthOrganization, GetSessionResponse } from "../../auth/schema.js";
import { normalizeOrganizationRoles } from "../../roles.js";
import { organizationScope } from "../organization-scope.js";
import { organizationCapabilities } from "../organization-switcher/index.js";
import type { organizationSwitcherMessages } from "../organization-switcher/messages.js";
import { assetUrl } from "../utils.js";
import type { OrganizationMembersTableProps } from "./schema.js";

export {
  organizationMembersTableBehaviours,
  organizationMembersTableLayers,
  organizationMembersTableOptions,
} from "./queries.js";

export const memberUserCell = ({ user }: AuthMember, baseUrl?: string) => ({
  label: user.name.trim() || user.email,
  description: user.email,
  imageSrc: assetUrl(user.image, baseUrl),
});

export const memberRoleItems = (
  { role }: AuthMember,
  messages: ReturnType<typeof organizationSwitcherMessages>,
) =>
  normalizeOrganizationRoles(role).map((value) => ({
    value,
    label: messages[`organization_role_${value}`],
  }));

export const organizationMemberRows = (
  members: readonly AuthMember[],
  props: {
    baseUrl?: string | undefined;
    currentUserId?: string | undefined;
    canManageMembers?: boolean | undefined;
  },
  messages: ReturnType<typeof organizationSwitcherMessages>,
) =>
  members.map((member) => {
    const roles = memberRoleItems(member, messages);
    const self = member.userId === props.currentUserId;
    return {
      id: member.id,
      user: memberUserCell(member, props.baseUrl),
      roles,
      joinedAt: member.createdAt,
      actionIds: [
        ...(props.canManageMembers ? ["roles"] : []),
        ...(self
          ? ["leave"]
          : props.canManageMembers && !roles.some(({ value }) => value === "owner")
            ? ["remove"]
            : []),
      ],
    };
  });

export const organizationMemberTableCopy = (
  m: ReturnType<typeof organizationSwitcherMessages>,
) => ({
  messages: {
    caption: m.organization_members_heading,
    user: m.organization_member_user,
    roles: m.organization_member_role,
    joined: m.organization_member_joined,
    empty: m.organization_members_empty,
    noRoles: m.organization_role_member,
  },
  actions: [
    { id: "roles", name: m.organization_member_role_edit },
    { id: "leave", name: m.organization_member_leave, variant: "destructive" as const },
    { id: "remove", name: m.organization_member_remove, variant: "destructive" as const },
  ],
});

export const memberTableScope = (
  props: OrganizationMembersTableProps,
  provider?: {
    baseUrl?: string | undefined;
    session: typeof GetSessionResponse.Type;
    organization: FullAuthOrganization | null;
  },
) => {
  const { baseUrl, organizationId, source } = organizationScope(props, provider);
  const active =
    source?.organization?.id === organizationId ? (source?.organization ?? null) : null;
  const currentUserId = props.currentUserId ?? source?.session?.user.id;
  return {
    baseUrl,
    organizationId,
    organizationSlug: props.organizationSlug ?? active?.slug ?? organizationId,
    currentUserId,
    canManageMembers:
      props.canManageMembers ?? organizationCapabilities(active, currentUserId, false).canUpdate,
  };
};
