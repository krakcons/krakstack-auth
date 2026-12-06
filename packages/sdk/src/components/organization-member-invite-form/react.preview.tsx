import { useState } from "react";
import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { memberPreview } from "../organization-members-table/index.preview.js";
import { OrganizationMemberInviteForm } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => {
  const [{ baseUrl, organizationId }] = useState(() => memberPreview(locale));
  return <OrganizationMemberInviteForm {...{ baseUrl, organizationId, locale }} />;
};
