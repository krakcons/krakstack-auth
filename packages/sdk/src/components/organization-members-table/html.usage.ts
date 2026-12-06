import { OrganizationMembersTable } from "@krak-stack/auth/organization-members-table/html";
import type { Html } from "effect/ui/html";

export const members = <Msg>(h: Html.H<Msg>) =>
  OrganizationMembersTable(h, { props: {} });
