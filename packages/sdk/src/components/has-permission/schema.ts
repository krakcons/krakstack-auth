import { Schema } from "effect";

export const PermissionList = Schema.Array(Schema.String);

export const HasPermissionPropsSchema = Schema.Struct({
  permission: Schema.String,
  permissions: Schema.optional(PermissionList),
}).annotate({ identifier: "HasPermissionProps" });

export type HasPermissionProps = typeof HasPermissionPropsSchema.Type;
