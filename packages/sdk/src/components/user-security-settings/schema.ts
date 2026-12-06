import { Schema } from "effect";
import { ContactLocale } from "../../schema.js";
import { UserButtonPropsSchema } from "../user-button/schema.js";
import { SelfServicePropsSchema } from "../user-button/self-service.js";

export const UserSecuritySettingsPropsSchema = SelfServicePropsSchema.annotate({
  identifier: "UserSecuritySettingsProps",
});
export type UserSecuritySettingsProps = typeof UserSecuritySettingsPropsSchema.Type;

export const UserSecuritySettingsDialogPropsSchema = Schema.Struct({
  baseUrl: UserButtonPropsSchema.fields.baseUrl,
  userId: Schema.String,
  email: Schema.String,
  locale: ContactLocale,
  messages: UserButtonPropsSchema.fields.messages,
  googleEnabled: Schema.Boolean,
  twoFactorEnabled: Schema.Boolean,
}).annotate({ identifier: "UserSecuritySettingsDialogProps" });

export type UserSecuritySettingsDialogProps = typeof UserSecuritySettingsDialogPropsSchema.Type;
