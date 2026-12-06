import { Schema } from "effect";

export const AssociatedProjectsNoticeProps = Schema.Struct({
  baseUrl: Schema.optional(Schema.String),
  target: Schema.Union([
    Schema.Struct({ kind: Schema.Literal("account"), userId: Schema.String }),
    Schema.Struct({
      kind: Schema.Literal("organization"),
      organizationId: Schema.String,
    }),
  ]),
  expanded: Schema.optional(Schema.Boolean),
  summary: Schema.String,
  viewLabel: Schema.String,
}).annotate({ identifier: "AssociatedProjectsNoticeProps" });
export type AssociatedProjectsNoticeProps =
  typeof AssociatedProjectsNoticeProps.Type;
