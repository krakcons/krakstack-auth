import {
  previewEmail,
  previewOrganizationId,
} from "../auth-preview-data.fixture.js";

export const consentPreview = {
  search:
    "?client_id=demo-client&scope=openid+profile+mcp%3Aread+offline_access&sig=demo-only",
  email: previewEmail,
  organizationId: previewOrganizationId,
};
