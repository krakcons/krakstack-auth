import { useAtomValue } from "@effect/atom-react";
import { AsyncResult, Atom } from "effect/reactivity";

import { associatedProjectsClasses as classes } from "./associated-projects.classes.js";
import { authClientApi } from "./auth-client-api.js";
import { ProjectCardList } from "./project-card-list.js";

const associatedProjectsAtom = Atom.family((baseUrl?: string) =>
  Atom.family((organizationId: string | null) =>
    authClientApi(baseUrl).query("authExtra", "listAssociatedProjects", {
      query: organizationId ? { organizationId } : {},
      timeToLive: "1 minute",
      reactivityKeys: [
        "associated-projects",
        organizationId ? `organization:${organizationId}` : "current-user",
      ],
    }),
  ),
);

export const AssociatedProjectsNotice = ({
  baseUrl,
  expanded = false,
  getSummary,
  organizationId = null,
  viewLabel,
}: {
  baseUrl?: string | undefined;
  expanded?: boolean;
  getSummary: (count: number) => string;
  organizationId?: string | null;
  viewLabel: string;
}) => {
  const result = useAtomValue(associatedProjectsAtom(baseUrl)(organizationId));
  const projects = AsyncResult.match(result, {
    onInitial: () => [],
    onFailure: () => [],
    onSuccess: ({ value }) => Array.from(value),
  });

  if (projects.length < (expanded ? 1 : 2)) return null;

  if (expanded) {
    return (
      <section className="space-y-2">
        <h3 className="text-muted-foreground text-xs font-medium">
          {getSummary(projects.length)}
        </h3>
        <ProjectCardList projects={projects} />
      </section>
    );
  }

  return (
    <div className={classes.root}>
      <details className={classes.details}>
        <summary className={classes.summary}>
          {getSummary(projects.length)}{" "}
          <span className={classes.viewLabel}>{viewLabel}</span>
        </summary>
        <div className={classes.list}>
          {projects.map((project) => (
            <span key={project.id} className={classes.badge}>
              {project.name}
            </span>
          ))}
        </div>
      </details>
    </div>
  );
};
