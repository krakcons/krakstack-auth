import { useState } from "react";
import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { memberPreview } from "./index.preview.js";
import { OrganizationMembersTable } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => {
  const [{ baseUrl, organizationId, organizationSlug }] = useState(() => memberPreview(locale));
  return <OrganizationMembersTable {...{ baseUrl, organizationId, organizationSlug, locale }} />;
};
