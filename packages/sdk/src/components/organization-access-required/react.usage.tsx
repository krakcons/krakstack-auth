import { OrganizationAccessRequired } from "@krak-stack/auth/organization-access-required/react";

export const Example = ({
  organizationName,
  contactEmail,
}: {
  organizationName: string;
  contactEmail: string;
}) => (
  <OrganizationAccessRequired
    organizationName={organizationName}
    contactEmail={contactEmail}
    signInHref="/sign-in"
  />
);
