import { Schema } from "effect";
import { AuthSessionResponse } from "../../auth/schema.js";
import { ContactLocale } from "../../schema.js";
import { UserButtonPropsSchema } from "../user-button/schema.js";
import { SelfServicePropsSchema } from "../user-button/self-service.js";

export const UserProfileFormPropsSchema = SelfServicePropsSchema.annotate({
  identifier: "UserProfileFormProps",
});
export type UserProfileFormProps = typeof UserProfileFormPropsSchema.Type;

export const ProfileName = Schema.NonEmptyString.annotate({ identifier: "UserProfileName" });

export const UserProfileFormDialogPropsSchema = Schema.Struct({
  baseUrl: UserButtonPropsSchema.fields.baseUrl,
  locale: ContactLocale,
  messages: UserButtonPropsSchema.fields.messages,
  email: Schema.String,
  name: Schema.String,
  image: Schema.String,
  metadata: AuthSessionResponse.fields.user.fields.metadata,
}).annotate({ identifier: "UserProfileFormDialogProps" });

export type UserProfileFormDialogProps = typeof UserProfileFormDialogPropsSchema.Type;
