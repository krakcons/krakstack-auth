import { OrganizationMemberRoleForm } from "@krak-stack/auth/organization-member-role-form/react";

export const Example = ({ close }: { close: () => void }) => (
  <OrganizationMemberRoleForm
    memberId="member_456"
    role="member"
    onSaved={close}
  />
);
