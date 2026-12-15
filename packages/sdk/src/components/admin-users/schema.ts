import { Query } from "@krak-stack/registry/query";
import { Schema } from "effect";
import { AdminListQuery } from "../../admin/schema.js";

export const AdminUsersTablePropsSchema = Schema.Struct({
  className: Schema.optional(Schema.String),
  messages: Schema.optional(
    Schema.Struct({ admin_action_impersonate: Schema.optional(Schema.String) }),
  ),
  baseUrl: Schema.optional(Schema.String),
  projectId: Schema.optional(Schema.NullOr(Schema.String)),
  locale: Schema.optional(Schema.String),
  reloadKey: Schema.optional(Schema.Finite),
  search: Schema.optional(Schema.toType(Query)),
}).annotate({ identifier: "AdminUsersTableProps" });
export type AdminUsersTableProps = typeof AdminUsersTablePropsSchema.Type;

export const AdminUsersFamilyKey = Schema.fromJsonString(
  Schema.Struct({ query: AdminListQuery, reloadKey: Schema.Finite }),
).annotate({ identifier: "AdminUsersFamilyKey" });

export const AdminUserAction = Schema.Literals([
  "impersonate",
  "ban",
  "unban",
]).annotate({ identifier: "AdminUserAction" });
export type AdminUserAction = typeof AdminUserAction.Type;
