import { View } from "effect/ui";
import { Html } from "effect/ui/html";
import { associatedProjectsClasses as classes } from "./classes.js";
import {
  associatedProjectsNoticeBehaviours,
  associatedProjectsNoticeData,
  associatedProjectsNoticeOptions,
} from "./index.js";

export const AssociatedProjectsNotice = Html.component(
  associatedProjectsNoticeOptions,
).make({
  ...associatedProjectsNoticeBehaviours,
  view: (h) => {
    const data = associatedProjectsNoticeData(h.props, h.queries);
    if (!data) return View.text("");
    const { projects, summary } = data;
    if (h.props.expanded)
      return h.ul
        .class("text-muted-foreground text-sm")
        .children(projects.map(({ name }) => h.li.children(name)));
    return h.div
      .class(classes.root)
      .children(
        h.details
          .class(classes.details)
          .children(
            h.summary
              .class(classes.summary)
              .children(
                summary,
                " ",
                h.span.class(classes.viewLabel).children(h.props.viewLabel),
              ),
            h.div
              .class(classes.list)
              .children(
                projects.map(({ name }) =>
                  h.span.class(classes.badge).children(name),
                ),
              ),
          ),
      );
  },
});
