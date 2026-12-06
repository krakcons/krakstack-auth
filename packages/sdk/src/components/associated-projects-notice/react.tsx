import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { Component } from "effect/ui";
import { associatedProjectsClasses as classes } from "./classes.js";
import { ProjectCardList } from "../project-card-list.js";
import {
  associatedProjectsNoticeBehaviours,
  associatedProjectsNoticeData,
  associatedProjectsNoticeKey,
  associatedProjectsNoticeLayers,
  associatedProjectsNoticeOptions,
} from "./index.js";
import type { AssociatedProjectsNoticeProps } from "./schema.js";

const NoticeModel = React.component(associatedProjectsNoticeOptions)
  .make(associatedProjectsNoticeBehaviours)
  .pipe(Component.provide(associatedProjectsNoticeLayers));

export const AssociatedProjectsNotice = (
  props: AssociatedProjectsNoticeProps,
) => <ScopedNotice key={associatedProjectsNoticeKey(props)} {...props} />;

const ScopedNotice = (props: AssociatedProjectsNoticeProps) => {
  const { queries } = React.useView(NoticeModel, props);
  const data = associatedProjectsNoticeData(props, queries);
  if (!data) return null;
  const { projects, summary } = data;
  if (props.expanded) {
    return (
      <section className="space-y-2">
        <h3 className="text-muted-foreground text-xs font-medium">{summary}</h3>
        <ProjectCardList projects={projects} />
      </section>
    );
  }
  return (
    <div className={classes.root}>
      <details className={classes.details}>
        <summary className={classes.summary}>
          {summary} <span className={classes.viewLabel}>{props.viewLabel}</span>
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
