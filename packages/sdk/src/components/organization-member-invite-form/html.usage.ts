import { OrganizationMemberInviteForm } from "@krak-stack/auth/organization-member-invite-form/html";
import type { Html } from "effect/ui/html";

export const invite = <Msg>(h: Html.H<Msg>, close: () => Msg) =>
  OrganizationMemberInviteForm(h, {
    props: {},
    onEmit: { Submit: close },
  });
