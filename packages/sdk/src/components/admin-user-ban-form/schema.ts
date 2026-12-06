import { Schema } from "effect";
import { AdminUser } from "../../admin/schema.js";

export const AdminUserBanAction = Schema.Literals(["ban", "unban"]).annotate({
  identifier: "AdminUserBanAction",
});
export type AdminUserBanAction = typeof AdminUserBanAction.Type;

export const AdminUserBanTarget = Schema.Struct({
  id: AdminUser.fields.id,
  name: AdminUser.fields.name,
  email: AdminUser.fields.email,
  banned: AdminUser.fields.banned,
}).annotate({ identifier: "AdminUserBanTarget" });

export const AdminUserBanSelection = Schema.Struct({
  action: AdminUserBanAction,
  user: AdminUserBanTarget,
}).annotate({ identifier: "AdminUserBanSelection" });

export const AdminUserBanFormPropsSchema = Schema.Struct({
  ...AdminUserBanSelection.fields,
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
}).annotate({ identifier: "AdminUserBanFormProps" });
export type AdminUserBanFormProps = typeof AdminUserBanFormPropsSchema.Type;
