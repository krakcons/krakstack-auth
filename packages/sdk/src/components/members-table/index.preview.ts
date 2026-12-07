import { Schema } from "effect";
import type { MembersTableProps } from "./schema.js";

export const MembersTablePreviewProps = Schema.Struct({
  locale: Schema.Literals(["en", "fr"]),
}).annotate({ identifier: "MembersTablePreviewProps" });

export const membersTablePreview = (locale: typeof MembersTablePreviewProps.Type.locale) => {
  const fr = locale === "fr";
  return {
    props: {
      locale,
      members: [
        {
          id: "membership-1",
          user: { label: "Sam Lee", description: "sam@example.com" },
          roles: [{ value: "reviewer", label: fr ? "Réviseur" : "Reviewer" }],
          joinedAt: new Date("2026-01-15T12:00:00Z"),
          actionIds: ["edit"],
        },
      ],
      actions: [{ id: "edit", name: fr ? "Modifier les rôles" : "Edit roles" }],
    } satisfies MembersTableProps,
    selected: fr ? "Membre sélectionné :" : "Selected member:",
  };
};
