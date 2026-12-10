import { Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { ListOrganizationProjects } from "../organization-switcher/queries.js";
import { GetUserButtonProjects } from "../user-button/index.js";
import { AssociatedProjectsNoticeProps } from "./schema.js";

export const associatedProjectsNoticeOptions = {
  name: "AssociatedProjectsNotice",
  props: AssociatedProjectsNoticeProps,
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
  queries: {
    organizationProjects: {
      query: ListOrganizationProjects,
      args: ({
        props: { baseUrl, target },
      }: {
        props: AssociatedProjectsNoticeProps;
      }) =>
        target.kind === "organization"
          ? { baseUrl, organizationId: target.organizationId }
          : undefined,
      restore: false,
      dropPrevious: true,
    },
    accountProjects: {
      query: GetUserButtonProjects,
      args: ({
        props: { baseUrl, target },
      }: {
        props: AssociatedProjectsNoticeProps;
      }) =>
        target.kind === "account"
          ? { baseUrl, userId: target.userId }
          : undefined,
      restore: false,
      dropPrevious: true,
    },
  },
} as const;

export const associatedProjectsNoticeBehaviours = {
  init: () => null,
  update: () => null,
};

export const associatedProjectsNoticeLayers = [
  ListOrganizationProjects.live,
  GetUserButtonProjects.live,
] as const;

export const associatedProjectsNoticeKey = ({
  baseUrl,
  target,
}: AssociatedProjectsNoticeProps) =>
  JSON.stringify([
    baseUrl,
    target.kind,
    target.kind === "account" ? target.userId : target.organizationId,
  ]);

type ProjectsResult = AsyncResult.AsyncResult<
  readonly { readonly id: string; readonly name: string }[],
  unknown
>;

export const associatedProjectsNoticeData = (
  props: AssociatedProjectsNoticeProps,
  queries?: {
    organizationProjects?: ProjectsResult;
    accountProjects?: ProjectsResult;
  },
) => {
  const result =
    props.target.kind === "account"
      ? queries?.accountProjects
      : queries?.organizationProjects;
  const projects = AsyncResult.getOrElse(
    result ?? AsyncResult.initial(),
    () => [],
  );
  if (projects.length < (props.expanded ? 1 : 2)) return;
  return {
    projects,
    summary: props.summary.replace(/\{count\}/g, String(projects.length)),
  };
};
