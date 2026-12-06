import type {
  AuthMember,
  FullAuthOrganization,
  GetSessionResponse,
} from "../../auth/schema.js";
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

export const memberTableScope = (
  props: OrganizationMembersTableProps,
  provider?: {
    baseUrl?: string | undefined;
    session: typeof GetSessionResponse.Type;
    organization: FullAuthOrganization | null;
  },
) => {
  const { baseUrl, organizationId, source } = organizationScope(
    props,
    provider,
  );
  const active =
    source?.organization?.id === organizationId
      ? (source?.organization ?? null)
      : null;
  const currentUserId = props.currentUserId ?? source?.session?.user.id;
  return {
    baseUrl,
    organizationId,
    organizationSlug: props.organizationSlug ?? active?.slug ?? organizationId,
    currentUserId,
    canManageMembers:
      props.canManageMembers ??
      organizationCapabilities(active, currentUserId, false).canUpdate,
  };
};
