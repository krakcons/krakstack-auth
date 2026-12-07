import { OrganizationMemberRolesForm } from "@krak-stack/auth/organization-member-roles-form/react";

export const Example = ({ close }: { close: () => void }) => (
  <OrganizationMemberRolesForm memberId="member_456" role="member" onSubmit={close} />
);
