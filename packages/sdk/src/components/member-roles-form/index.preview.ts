import { Schema } from "effect";
import type { MemberRolesFormProps } from "./schema.js";

export const MemberRolesFormPreviewProps = Schema.Struct({
  locale: Schema.Literals(["en", "fr"]),
}).annotate({ identifier: "MemberRolesFormPreviewProps" });

export const memberRolesFormPreview = (locale: typeof MemberRolesFormPreviewProps.Type.locale) => {
  const fr = locale === "fr";
  return {
    props: {
      roles: [
        { value: "reviewer", label: fr ? "Réviseur" : "Reviewer" },
        { value: "editor", label: fr ? "Éditeur" : "Editor" },
      ],
      locale,
      defaultValue: ["reviewer"],
      messages: { roles: fr ? "Rôles du projet" : "Project roles" },
    } satisfies MemberRolesFormProps,
    saved: fr ? "Rôles enregistrés." : "Roles saved.",
  };
};
