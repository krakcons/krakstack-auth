import type { Html } from "effect/ui/html";
import { associatedProjectsClasses as classes } from "./associated-projects.classes.js";

export const associatedProjects = <Msg>(
  h: Html.H<Msg>,
  projects: readonly { readonly name: string }[],
  summary: string,
  viewLabel: string,
) =>
  projects.length > 1 &&
  h.div.class(classes.root).children(
    h.details.class(classes.details).children(
      h.summary.class(classes.summary).children(
        summary,
        " ",
        h.span.class(classes.viewLabel).children(viewLabel),
      ),
      h.div.class(classes.list).children(
        projects.map(({ name }) => h.span.class(classes.badge).children(name)),
      ),
    ),
  );
