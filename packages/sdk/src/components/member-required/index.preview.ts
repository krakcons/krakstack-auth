import { m } from "@/paraglide/messages";
import { previewOrganizationId } from "../auth-preview-data.fixture.js";

export const memberPreview = (locale: "en" | "fr") => ({
  organizationId: previewOrganizationId,
  content: m.component_docs_demo_member({}, { locale }),
  note: m.component_docs_demo_note({}, { locale }),
});
