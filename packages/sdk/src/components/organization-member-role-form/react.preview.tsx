import { useState } from "react";
import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { memberPreview } from "../organization-members-table/index.preview.js";
import { OrganizationMemberRoleForm } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => {
  const [{ baseUrl, organizationId, memberId, role }] = useState(() => memberPreview(locale));
  return <OrganizationMemberRoleForm {...{ baseUrl, organizationId, memberId, role, locale }} />;
};
