import { Schema } from "effect";
import {
  ContactLocale,
  SocialPlatform,
  USER_CONTACT_LIMIT,
  type ContactEmail as ContactEmailValue,
  type ContactPhone as ContactPhoneValue,
  type ContactSocial as ContactSocialValue,
  type ContactWebsite as ContactWebsiteValue,
} from "../../schema.js";
import { defaultMessages, type UserButtonMessageKey } from "./messages.js";
import { AdminOrganizationsTablePropsSchema } from "../admin-organizations/schema.js";
import { AdminUsersTablePropsSchema } from "../admin-users/schema.js";

export const UserButtonDialogSchema = Schema.Literals([
  "deleteAccount",
  "account",
  "security",
  "apiKeys",
  "adminUsers",
  "adminOrganizations",
]).annotate({ identifier: "UserButtonDialog" });
export type UserButtonDialog = typeof UserButtonDialogSchema.Type;

const UserButtonMessageKeys = Schema.Literals(
  Object.keys(defaultMessages.en) as UserButtonMessageKey[],
).annotate({ identifier: "UserButtonMessageKeys" });

const adminTableLabels = {
  menuLabel: Schema.optional(Schema.String),
  title: Schema.optional(Schema.String),
  description: Schema.optional(Schema.String),
};

export const UserButtonPropsSchema = Schema.Struct({
  className: Schema.optional(Schema.String),
  baseUrl: Schema.optional(Schema.String),
  signOutRedirect: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.String),
  variant: Schema.optional(
    Schema.NullOr(
      Schema.Literals(["default", "outline", "secondary", "ghost", "destructive", "link"]),
    ),
  ),
  size: Schema.optional(
    Schema.NullOr(
      Schema.Literals(["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"]),
    ),
  ),
  side: Schema.optional(
    Schema.Literals(["bottom", "top", "left", "right", "inline-start", "inline-end"]),
  ),
  defaultDialog: Schema.optional(Schema.NullOr(UserButtonDialogSchema)),
  hideTrigger: Schema.optional(Schema.Boolean),
  apiKeyPermissions: Schema.optional(Schema.Record(Schema.String, Schema.Array(Schema.String))),
  messages: Schema.optional(Schema.Record(UserButtonMessageKeys, Schema.optional(Schema.String))),
  dialog: Schema.optional(Schema.NullOr(UserButtonDialogSchema)),
  adminUsers: Schema.optional(Schema.Struct({
    ...adminTableLabels,
    className: AdminUsersTablePropsSchema.fields.className,
    messages: AdminUsersTablePropsSchema.fields.messages,
  }).annotate({ identifier: "UserButtonAdminUsers" })),
  adminOrganizations: Schema.optional(Schema.Struct({
    ...adminTableLabels,
    className: AdminOrganizationsTablePropsSchema.fields.className,
    messages: AdminOrganizationsTablePropsSchema.fields.messages,
  }).annotate({ identifier: "UserButtonAdminOrganizations" })),
}).annotate({ identifier: "UserButtonProps" });
export type UserButtonProps = typeof UserButtonPropsSchema.Type;

export type UserFormType = {
  name: string;
  image: File | string | null;
  emails: ReadonlyArray<ContactEmailValue>;
  phones: ReadonlyArray<ContactPhoneValue>;
  websites: ReadonlyArray<ContactWebsiteValue>;
  socials: ReadonlyArray<ContactSocialValue>;
};

const ContactFormTranslation = Schema.Struct({
  locale: ContactLocale,
  label: Schema.String,
}).annotate({ identifier: "ContactFormTranslation" });
const ContactFormTranslations = Schema.Array(ContactFormTranslation).annotate({
  identifier: "ContactFormTranslations",
});
export const UserContactEmailsForm = Schema.Array(
  Schema.Struct({
    email: Schema.String,
    translations: ContactFormTranslations,
  }).annotate({ identifier: "UserContactEmailForm" }),
)
  .check(Schema.isMaxLength(USER_CONTACT_LIMIT))
  .annotate({ identifier: "UserContactEmailsForm" });
export const UserContactPhonesForm = Schema.Array(
  Schema.Struct({
    number: Schema.String,
    extension: Schema.optional(Schema.String),
    translations: ContactFormTranslations,
  }).annotate({ identifier: "UserContactPhoneForm" }),
)
  .check(Schema.isMaxLength(USER_CONTACT_LIMIT))
  .annotate({ identifier: "UserContactPhonesForm" });
export const UserContactWebsitesForm = Schema.Array(
  Schema.Struct({
    url: Schema.String,
    translations: ContactFormTranslations,
  }).annotate({ identifier: "UserContactWebsiteForm" }),
)
  .check(Schema.isMaxLength(USER_CONTACT_LIMIT))
  .annotate({ identifier: "UserContactWebsitesForm" });
export const UserContactSocialsForm = Schema.Array(
  Schema.Struct({
    platform: SocialPlatform,
    url: Schema.String,
    translations: ContactFormTranslations,
  }).annotate({ identifier: "UserContactSocialForm" }),
)
  .check(Schema.isMaxLength(USER_CONTACT_LIMIT))
  .annotate({ identifier: "UserContactSocialsForm" });
