import { AdminOrganizationFormLive } from "@krak-stack/auth/admin-organization-form/html";
import type { Html } from "effect/ui/html";

export const organizationForm = <Msg>(
  h: Html.H<Msg>,
  closeForm: () => Msg,
  refreshOrganizationsAndClose: () => Msg,
) =>
  AdminOrganizationFormLive(h, {
    props: {},
    onEmit: {
      Closed: closeForm,
      Saved: refreshOrganizationsAndClose,
    },
  });
