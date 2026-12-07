import { Schema } from "effect";
import { UiSchema } from "effect/ui";

export const MemberRoleSelection = Schema.Array(Schema.String).annotate({
  identifier: "MemberRoleSelection",
});

export const MemberRolesFormMessages = Schema.Struct({
  roles: Schema.optional(Schema.String),
  submit: Schema.optional(Schema.String),
}).annotate({ identifier: "MemberRolesFormMessages" });
export type MemberRolesFormMessages = typeof MemberRolesFormMessages.Type;

export const MemberRolesFormPropsSchema = Schema.Struct({
  roles: Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })),
  defaultValue: Schema.optional(MemberRoleSelection),
  value: Schema.optional(MemberRoleSelection),
  locale: Schema.optional(Schema.String),
  messages: Schema.optional(MemberRolesFormMessages),
  pending: Schema.optional(Schema.Boolean),
  submitDisabled: Schema.optional(Schema.Boolean),
  invalid: Schema.optional(Schema.Boolean),
  error: Schema.optional(Schema.String),
}).annotate({ identifier: "MemberRolesFormProps" });

export type MemberRolesFormProps = typeof MemberRolesFormPropsSchema.Type;

export const MemberRolesFormEvent = UiSchema.TaggedEnum({
  Changed: { roles: MemberRoleSelection },
  Submit: { roles: MemberRoleSelection },
}).annotate({ identifier: "MemberRolesFormEvent" });
