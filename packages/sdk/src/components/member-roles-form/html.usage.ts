import { MemberRolesForm } from "@krak-stack/auth/member-roles-form/html";
import type { Html } from "effect/ui/html";

export const editRoles = <Msg>(h: Html.H<Msg>, saveRoles: (roles: readonly string[]) => Msg) =>
  MemberRolesForm(h, {
    props: {
      roles: [
        { value: "reviewer", label: "Reviewer" },
        { value: "editor", label: "Editor" },
      ],
      defaultValue: ["reviewer"],
      messages: { roles: "Project roles" },
    },
    onEmit: (event) => (event._tag === "Submit" ? saveRoles(event.roles) : undefined),
  });
