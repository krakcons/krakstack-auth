import { useState } from "react";
import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { memberPreview } from "../organization-members-table/index.preview.js";
import { OrganizationMemberRolesForm } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => {
  const [{ baseUrl, organizationId, memberId, role }] = useState(() => memberPreview(locale));
  return <OrganizationMemberRolesForm {...{ baseUrl, organizationId, memberId, role, locale }} />;
};
