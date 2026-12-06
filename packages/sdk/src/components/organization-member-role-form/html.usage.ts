import { OrganizationMemberRoleForm } from "@krak-stack/auth/organization-member-role-form/html";
import type { Html } from "effect/ui/html";

export const editRoles = <Msg>(h: Html.H<Msg>, close: () => Msg) =>
  OrganizationMemberRoleForm(h, {
    props: { memberId: "member_456", role: "member" },
    onEmit: { Saved: close, BackRequested: () => undefined },
  });
