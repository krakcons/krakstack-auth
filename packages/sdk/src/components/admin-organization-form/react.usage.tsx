import { AdminOrganizationForm } from "@krak-stack/auth/admin-organization-form/react";

export const Example = ({
  closeForm,
  refreshOrganizations,
}: {
  closeForm: () => void;
  refreshOrganizations: () => void;
}) => (
  <AdminOrganizationForm onClose={closeForm} onSaved={refreshOrganizations} />
);
