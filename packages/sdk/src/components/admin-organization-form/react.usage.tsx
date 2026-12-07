import { AdminOrganizationForm } from "@krak-stack/auth/admin-organization-form/react";

export const Example = ({
  refreshOrganizations,
}: {
  refreshOrganizations: () => void;
}) => <AdminOrganizationForm onSubmit={refreshOrganizations} />;
