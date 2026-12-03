import { m } from "@/paraglide/messages";
import { previewEmail } from "../auth-preview-data.fixture.js";
import type { OrganizationAccessRequiredSharedProps } from "./schema.js";

export const organizationAccessScenario = (locale: "en" | "fr") => {
  const organizationName = m.component_docs_demo_requested_organization(
    {},
    { locale },
  );
  const props = {
    organizationName,
    contactEmail: "access@example.invalid",
    signInHref: "/sign-in",
    messages: {
      member_required_org_description: m.component_docs_demo_access_denied(
        { organization: organizationName },
        { locale },
      ),
    },
  } satisfies OrganizationAccessRequiredSharedProps;
  return {
    props,
    accountEmail: previewEmail,
    switched: m.component_docs_demo_switch_account_complete({}, { locale }),
    reset: m.component_docs_demo_reset_preview({}, { locale }),
  };
};
