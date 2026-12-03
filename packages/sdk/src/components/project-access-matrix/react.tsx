import { Check, Minus } from "lucide-react";
import { matrixClasses as styles } from "./classes.js";
import { projectAccessMatrix } from "./index.js";
import type { ProjectAccessMatrixProps } from "./schema.js";

export type {
  ProjectAccessMatrixAccess,
  ProjectAccessMatrixMessages,
  ProjectAccessMatrixProps,
} from "./schema.js";

export const ProjectAccessMatrix = <Action extends string, Role extends string>(
  props: ProjectAccessMatrixProps<Action, Role>,
) => {
  const { text, tables } = projectAccessMatrix(props);
  return (
    <div className={styles.root}>
      {tables.map(({ title, columns, rows }, index) => (
        <section key={index} className={styles.section}>
          <h3 className={styles.heading}>{title}</h3>
          <div className={styles.scroll}>
            <table className={styles.table} aria-label={title}>
              <thead className={styles.header}>
                <tr>
                  <th className={styles.headerCell} scope="col">
                    {text.resource}
                  </th>
                  <th className={styles.headerCell} scope="col">
                    {text.action}
                  </th>
                  {columns.map(({ id, label }) => (
                    <th className={styles.grantHeader} scope="col" key={id}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr className={styles.row} key={row.permission}>
                    <th className={styles.resource} scope="row">
                      {row.resourceLabel}
                      <code className={styles.code}>{row.resource}</code>
                    </th>
                    <td className={styles.action}>
                      {row.actionLabel}
                      <code className={styles.code}>{row.action}</code>
                    </td>
                    {row.cells.map(({ id, allowed }) => (
                      <td className={styles.grant} key={id}>
                        <span className="sr-only">
                          {allowed ? text.allowed : text.denied}
                        </span>
                        {allowed ? (
                          <Check
                            aria-hidden="true"
                            className={styles.allowed}
                          />
                        ) : (
                          <Minus aria-hidden="true" className={styles.denied} />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
};
