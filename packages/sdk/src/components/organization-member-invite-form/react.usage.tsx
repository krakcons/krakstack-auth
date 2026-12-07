import { OrganizationMemberInviteForm } from "@krak-stack/auth/organization-member-invite-form/react";

export const Example = ({ close }: { close: () => void }) => (
  <OrganizationMemberInviteForm onSubmit={close} />
);
