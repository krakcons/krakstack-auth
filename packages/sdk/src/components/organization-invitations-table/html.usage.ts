import { OrganizationInvitationsTable } from "@krak-stack/auth/organization-invitations-table/html";
import type { Html } from "effect/ui/html";

// Render inside KrakstackProvider and KrakstackAuthProvider.
export const invitations = <Msg>(h: Html.H<Msg>) =>
  OrganizationInvitationsTable(h, { props: {} });
