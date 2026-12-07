import { OrganizationMemberRolesForm } from "@krak-stack/auth/organization-member-roles-form/html";
import type { Html } from "effect/ui/html";

export const editRoles = <Msg>(h: Html.H<Msg>, close: () => Msg) =>
  OrganizationMemberRolesForm(h, {
    props: { memberId: "member_456", role: "member" },
    onEmit: { Submit: close },
  });
