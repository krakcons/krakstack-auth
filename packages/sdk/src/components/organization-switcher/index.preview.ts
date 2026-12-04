import { m } from "@/paraglide/messages";
import {
  previewApiKeyPermissions,
  previewOrganizationId,
  previewSession,
} from "../auth-preview-data.fixture.js";
import type { FullAuthOrganization } from "../../auth/schema.js";

export const organizationSwitcherPreviewProps = {
  className: "max-w-xs",
  apiKeyPermissions: previewApiKeyPermissions,
};

export const organizationSwitcherScenario = (locale: "en" | "fr") => {
  const session = previewSession(locale);
  const organization: FullAuthOrganization = {
    id: previewOrganizationId,
    slug: previewOrganizationId,
    name: m.component_docs_demo_organization({}, { locale }),
    createdAt: session.session.createdAt,
    logo: null,
    metadata: null,
    parentId: null,
    invitations: [],
    members: [
      {
        id: "demo-member",
        organizationId: previewOrganizationId,
        userId: session.user.id,
        createdAt: session.session.createdAt,
        role: "owner",
        user: session.user,
      },
    ],
  };
  return {
    organization,
    session: {
      ...session,
      session: { ...session.session, activeOrganizationId: organization.id },
    },
  };
};
