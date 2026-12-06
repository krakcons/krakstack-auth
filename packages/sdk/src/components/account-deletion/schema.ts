import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { UserButtonPropsSchema } from "../user-button/schema.js";

export const AccountDeletionProps = Schema.Struct({
  baseUrl: UserButtonPropsSchema.fields.baseUrl,
  userId: Schema.String,
  locale: UserButtonPropsSchema.fields.locale,
  messages: UserButtonPropsSchema.fields.messages,
}).annotate({ identifier: "UserDeletionPanelProps" });

export const AccountDeletionPassword = Schema.Redacted(Schema.String);
export const AccountDeletionModel = Schema.Struct({
  confirmation: Schema.String,
  status: Schema.Literals(["idle", "pending", "failed", "complete"]),
}).annotate({ identifier: "UserDeletionPanelModel" });
export const AccountDeletionMessage = UiSchema.TaggedEnum({
  Close: {},
  Confirm: { value: Schema.String },
  Submit: { password: AccountDeletionPassword, confirmation: Schema.String },
  Refresh: {},
  Failed: {},
  Completed: {},
}).annotate({ identifier: "AccountDeletionMessage" });
export const AccountDeletionEvent = UiSchema.TaggedEnum({
  Closed: {},
  Deleted: {},
}).annotate({ identifier: "AccountDeletionEvent" });
