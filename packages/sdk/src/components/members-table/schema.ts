import { Schema } from "effect";
import { UiSchema } from "effect/ui";

const MemberRow = Schema.Struct({
  id: Schema.NonEmptyString,
  user: Schema.Struct({
    label: Schema.String,
    description: Schema.optional(Schema.String),
    imageSrc: Schema.optional(Schema.String),
  }),
  roles: Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })),
  joinedAt: Schema.Date,
  actionIds: Schema.optional(Schema.Array(Schema.String)),
}).annotate({ identifier: "MembersTableRow" });
export type MembersTableRow = typeof MemberRow.Type;

export const MembersTableMessages = Schema.Struct({
  caption: Schema.optional(Schema.String),
  user: Schema.optional(Schema.String),
  roles: Schema.optional(Schema.String),
  joined: Schema.optional(Schema.String),
  empty: Schema.optional(Schema.String),
  noRoles: Schema.optional(Schema.String),
}).annotate({ identifier: "MembersTableMessages" });
export type MembersTableMessages = typeof MembersTableMessages.Type;

export const MembersTablePropsSchema = Schema.Struct({
  members: Schema.Array(MemberRow),
  messages: Schema.optional(MembersTableMessages),
  actions: Schema.optional(
    Schema.Array(
      Schema.Struct({
        id: Schema.NonEmptyString,
        name: Schema.String,
        variant: Schema.optionalKey(Schema.Literals(["default", "destructive"])),
      }),
    ),
  ),
  exportName: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
  loading: Schema.optional(Schema.Boolean),
  pending: Schema.optional(Schema.Boolean),
  error: Schema.optional(Schema.String),
}).annotate({ identifier: "MembersTableProps" });
export type MembersTableProps = typeof MembersTablePropsSchema.Type;

export const MembersTableEvent = UiSchema.TaggedEnum({
  ActionRequested: { memberId: Schema.NonEmptyString, actionId: Schema.NonEmptyString },
}).annotate({ identifier: "MembersTableEvent" });
