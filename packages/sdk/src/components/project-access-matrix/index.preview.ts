import type { ProjectAccessMatrixProps } from "./schema.js";

export const matrixExample = (
  locale: "en" | "fr",
): ProjectAccessMatrixProps => ({
  locale,
  access: {
    project: "workspace",
    actions: ["report:read", "report:publish"],
    roles: {
      owner: ["report:read", "report:publish"],
      viewer: ["report:read"],
    },
    apiKeys: {
      user: ["report:read"],
      organization: ["report:read", "report:publish"],
    },
  },
  labels: {
    project: "workspace",
    roles:
      locale === "fr"
        ? { owner: "Propriétaire", viewer: "Lecteur" }
        : { owner: "Owner", viewer: "Viewer" },
    permissions: {
      report:
        locale === "fr"
          ? { label: "Rapport", actions: { read: "Lire", publish: "Publier" } }
          : { label: "Report", actions: { read: "Read", publish: "Publish" } },
    },
  },
});
