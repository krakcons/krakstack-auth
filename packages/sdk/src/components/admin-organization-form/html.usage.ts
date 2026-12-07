import { AdminOrganizationFormLive } from "@krak-stack/auth/admin-organization-form/html";
import type { Html } from "effect/ui/html";

export const organizationForm = <Msg>(
  h: Html.H<Msg>,
  refreshOrganizations: () => Msg,
) =>
  AdminOrganizationFormLive(h, {
    props: {},
    onEmit: {
      Submit: refreshOrganizations,
    },
  });
