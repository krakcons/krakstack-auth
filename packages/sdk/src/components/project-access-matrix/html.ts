import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { Check, Minus } from "@krak-stack/registry/lucide-effect";
import { matrixClasses as styles } from "./classes.js";
import { projectAccessMatrix } from "./index.js";
import { ProjectAccessMatrixPropsSchema } from "./schema.js";

export type { ProjectAccessMatrixProps } from "./schema.js";

export const ProjectAccessMatrix = Html.component({
  name: "ProjectAccessMatrix",
  props: ProjectAccessMatrixPropsSchema,
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) => {
    const { text, tables } = projectAccessMatrix(h.props);
    return h.div.class(styles.root).children(
      tables.map(({ title, columns, rows }) =>
        h.section.class(styles.section).children(
          h.h3.class(styles.heading).children(title),
          h.div.class(styles.scroll).children(
            h.table
              .class(styles.table)
              .attr("aria-label", title)
              .children(
                h.thead.class(styles.header).children(
                  h.tr.children(
                    h.th
                      .class(styles.headerCell)
                      .attr("scope", "col")
                      .children(text.resource),
                    h.th
                      .class(styles.headerCell)
                      .attr("scope", "col")
                      .children(text.action),
                    columns.map(({ label }) =>
                      h.th
                        .class(styles.grantHeader)
                        .attr("scope", "col")
                        .children(label),
                    ),
                  ),
                ),
                h.tbody.children(
                  rows.map((row) =>
                    h.tr.class(styles.row).children(
                      h.th
                        .class(styles.resource)
                        .attr("scope", "row")
                        .children(
                          row.resourceLabel,
                          h.code.class(styles.code).children(row.resource),
                        ),
                      h.td
                        .class(styles.action)
                        .children(
                          row.actionLabel,
                          h.code.class(styles.code).children(row.action),
                        ),
                      row.cells.map(({ allowed }) =>
                        h.td
                          .class(styles.grant)
                          .children(
                            h.span
                              .class("sr-only")
                              .children(allowed ? text.allowed : text.denied),
                            allowed
                              ? Check(h, {
                                  size: 16,
                                  className: styles.allowed,
                                })
                              : Minus(h, {
                                  size: 16,
                                  className: styles.denied,
                                }),
                          ),
                      ),
                    ),
                  ),
                ),
              ),
          ),
        ),
      ),
    );
  },
});
