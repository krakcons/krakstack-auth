import { Effect, Redacted, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { AuthBadRequest } from "../../auth/schema.js";
import {
  ContactLocale,
  decodeUserMetadata,
  SocialPlatform,
  USER_CONTACT_LIMIT,
} from "../../schema.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import { GetAuthSession } from "../auth-provider/index.js";
import { ContactPhoneDraft, invalidContactPhone } from "../contact-methods/phone.js";
import { UserAccountActionError, saveUserProfile } from "../user-button/account-actions.js";
import { userContactEmailDefaults } from "../user-button/index.js";
import { userButtonMessageFns, userButtonMessages } from "../user-button/messages.js";
import { UserProfileFormDialogPropsSchema } from "./schema.js";
import type { UserProfileFormDialogProps } from "./schema.js";
import { ProfileName } from "./schema.js";

export const Group = Schema.Literals(["emails", "phones", "websites", "socials"]).annotate({
  identifier: "ProfileContactGroup",
});
export const Column = Schema.Literals(["value", "platform", "label"]).annotate({
  identifier: "ProfileContactColumn",
});
const Row = Schema.Struct({
  id: Schema.Int,
  value: Schema.String,
  extension: Schema.String,
  phoneDraft: Schema.optional(ContactPhoneDraft),
  platform: SocialPlatform,
  labels: Schema.Struct({ en: Schema.String, fr: Schema.String }),
}).annotate({ identifier: "ProfileContactRow" });
const Contacts = Schema.Struct({
  emails: Schema.Array(Row),
  phones: Schema.Array(Row),
  websites: Schema.Array(Row),
  socials: Schema.Array(Row),
}).annotate({ identifier: "ProfileContacts" });
const ImageFile = Schema.Redacted(Schema.instanceOf(File)).annotate({
  identifier: "ProfileImageFile",
});
const Failure = Schema.Struct({
  kind: Schema.Literals(["name", "save", "invalid", "upload"]),
  feedback: Schema.optional(Schema.String),
}).annotate({ identifier: "ProfileSaveFailure" });
const Model = Schema.Struct({
  name: Schema.String,
  contacts: Contacts,
  nextId: Schema.Int,
  openPlatformRow: Schema.optional(Schema.Int),
  imageFile: Schema.optional(ImageFile),
  imageRemoved: Schema.Boolean,
  imageKey: Schema.Int,
  editingLocale: ContactLocale,
  pending: Schema.Boolean,
  issue: Schema.optional(Failure),
}).annotate({ identifier: "UserProfileFormModel" });
export const Message = UiSchema.TaggedEnum({
  Name: { value: Schema.String },
  Add: { group: Group },
  Remove: { group: Group, id: Schema.Int },
  Edit: { group: Group, id: Schema.Int, column: Column, value: Schema.String },
  EditPhone: { id: Schema.Int, draft: ContactPhoneDraft },
  PlatformOpenChanged: { id: Schema.Int, open: Schema.Boolean },
  Locale: { locale: ContactLocale },
  Image: { file: Schema.optional(ImageFile) },
  RemoveImage: {},
  Submit: { name: Schema.String },
  Failed: { issue: Failure },
  Saved: {},
});
export const UserProfileFormEvent = UiSchema.TaggedEnum({
  Submit: {},
  PendingChanged: { pending: Schema.Boolean },
});
const Events = UserProfileFormEvent;
export class SaveUserButtonProfile extends Command.Service<SaveUserButtonProfile>()(
  "auth/SaveUserButtonProfile",
  {
    args: {
      baseUrl: UserProfileFormDialogPropsSchema.fields.baseUrl,
      email: Schema.String,
      name: Schema.String,
      image: Schema.NullOr(Schema.String),
      imageFile: Schema.optional(ImageFile),
      contacts: Contacts,
    },
    success: Schema.Void,
    error: Failure,
  },
) {
  static live = this.toLayer(({ baseUrl, email, name, image, imageFile, contacts }) => {
    const translations = (row: typeof Row.Type) => [
      { locale: "en" as const, label: row.labels.en },
      { locale: "fr" as const, label: row.labels.fr },
    ];
    return saveUserProfile(
      {
        name,
        image: imageFile ? Redacted.value(imageFile) : image,
        emails: contacts.emails.map((row) => ({
          email: row.value,
          translations: translations(row),
        })),
        phones: contacts.phones.map((row) => {
          const details = row.phoneDraft?.details;
          return {
            number: row.phoneDraft ? details?.e164 ?? "" : row.value,
            extension: row.phoneDraft ? details?.extension ?? "" : row.extension,
            translations: translations(row),
          };
        }),
        websites: contacts.websites.map((row) => ({
          url: row.value,
          translations: translations(row),
        })),
        socials: contacts.socials.map((row) => ({
          url: row.value,
          platform: row.platform,
          translations: translations(row),
        })),
      },
      email,
      { invalid: "invalid", upload: "upload" },
      baseUrl,
    ).pipe(
      Effect.mapError((error): typeof Failure.Type => {
        if (
          error instanceof UserAccountActionError &&
          (error.message === "invalid" || error.message === "upload")
        ) {
          return { kind: error.message };
        }
        return {
          kind: "save",
          feedback: error instanceof AuthBadRequest ? error.message : undefined,
        };
      }),
      Effect.andThen(GetAuthSession.invalidate({ baseUrl })),
      Effect.andThen(Effect.sync(notifyAuthChange)),
    );
  });
}

export const contactLimit = (group: typeof Group.Type) =>
  USER_CONTACT_LIMIT - (group === "emails" ? 1 : 0);
export const socialPlatforms = SocialPlatform.literals.map((value) => ({
  value,
  label: value,
}));
const blank = (id: number): typeof Row.Type => ({
  id,
  value: "",
  extension: "",
  platform: "linkedin",
  labels: { en: "", fr: "" },
});

export const userProfileFormOptions = {
  name: "UserProfileForm",
  props: UserProfileFormDialogPropsSchema,
  model: Model,
  message: Message,
  events: Events,
  restore: false,
} as const;

export const userProfileCopy = (props: UserProfileFormDialogProps) =>
  userButtonMessageFns(userButtonMessages(props.messages, props.locale));

export const userProfileIssue = (
  issue: typeof Failure.Type | undefined,
  m: ReturnType<typeof userProfileCopy>,
) => {
  switch (issue?.kind) {
    case "name":
      return m.user_form_name_required();
    case "invalid":
      return m.user_contact_validation_error();
    case "upload":
      return m.user_profile_image_upload_error();
    case "save":
      return issue.feedback || m.user_form_update_error();
    default:
      return undefined;
  }
};

type ProfileModel = typeof Model.Type;
type ProfileMessage = typeof Message.Type;
type ProfileEvent = typeof Events.Type;
type ProfileBehaviours = {
  init: (context: { props: UserProfileFormDialogProps }) => ProfileModel;
  update: (
    context: Component.Update<
      ProfileModel,
      ProfileMessage,
      ProfileEvent,
      UserProfileFormDialogProps
    >,
    message: ProfileMessage,
  ) =>
    | ProfileModel
    | Component.Step<ProfileModel, ProfileMessage, ProfileEvent, SaveUserButtonProfile>;
};

export const userProfileFormBehaviours: ProfileBehaviours = {
  init: ({ props }: { props: UserProfileFormDialogProps }) => {
    const metadata = decodeUserMetadata(props.metadata);
    let nextId = 0;
    const row = (
      value: string,
      contact: {
        translations?: ReadonlyArray<{ locale: "en" | "fr"; label: string }>;
      },
    ): typeof Row.Type => ({
      ...blank(nextId++),
      value,
      labels: {
        en: contact.translations?.find(({ locale }) => locale === "en")?.label ?? "",
        fr: contact.translations?.find(({ locale }) => locale === "fr")?.label ?? "",
      },
    });
    return {
      name: props.name,
      contacts: {
        emails: userContactEmailDefaults(metadata, props.email).map((item) =>
          row(item.email, item),
        ),
        phones: (metadata.phones ?? []).map((item) => ({
          ...row(item.number, item),
          extension: item.extension ?? "",
        })),
        websites: (metadata.websites ?? []).map((item) => row(item.url, item)),
        socials: (metadata.socials ?? []).map((item) => ({
          ...row(item.url, item),
          platform: item.platform,
        })),
      },
      nextId,
      imageRemoved: false,
      imageKey: 0,
      editingLocale: props.locale,
      pending: false,
    };
  },
  update: Component.define(userProfileFormOptions).update(($, message) => {
    const model = $.model;
    switch (message._tag) {
      case "Name":
        return model.pending ? model : { ...model, name: message.value };
      case "Add": {
        const rows = model.contacts[message.group];
        return model.pending || rows.length >= contactLimit(message.group)
          ? model
          : {
              ...model,
              nextId: model.nextId + 1,
              contacts: {
                ...model.contacts,
                [message.group]: [...rows, blank(model.nextId)],
              },
            };
      }
      case "Remove":
        return model.pending
          ? model
          : {
              ...model,
              openPlatformRow:
                message.id === model.openPlatformRow ? undefined : model.openPlatformRow,
              contacts: {
                ...model.contacts,
                [message.group]: model.contacts[message.group].filter(
                  (row) => row.id !== message.id,
                ),
              },
            };
      case "Edit":
        return model.pending
          ? model
          : {
              ...model,
              contacts: {
                ...model.contacts,
                [message.group]: model.contacts[message.group].map((row) => {
                  if (row.id !== message.id) return row;
                  if (message.column === "label")
                    return {
                      ...row,
                      labels: {
                        ...row.labels,
                        [model.editingLocale]: message.value,
                      },
                    };
                  if (message.column === "platform")
                    return Schema.is(SocialPlatform)(message.value)
                      ? { ...row, platform: message.value }
                      : row;
                  return { ...row, [message.column]: message.value };
                }),
              },
            };
      case "EditPhone":
        return model.pending ? model : {
          ...model,
          contacts: {
            ...model.contacts,
            phones: model.contacts.phones.map((row) =>
              row.id === message.id ? { ...row, phoneDraft: message.draft } : row,
            ),
          },
        };
      case "PlatformOpenChanged":
        if (model.pending) return model;
        if (message.open) return { ...model, openPlatformRow: message.id };
        return model.openPlatformRow === message.id
          ? { ...model, openPlatformRow: undefined }
          : model;
      case "Locale":
        return { ...model, editingLocale: message.locale };
      case "Image":
        return model.pending ? model : { ...model, imageFile: message.file };
      case "RemoveImage":
        return model.pending
          ? model
          : {
              ...model,
              imageFile: undefined,
              imageRemoved: true,
              imageKey: model.imageKey + 1,
            };
      case "Submit":
        if (model.pending) return model;
        if (!Schema.is(ProfileName)(message.name.trim())) {
          return { ...model, issue: { kind: "name" } };
        }
        if (model.contacts.phones.some(({ phoneDraft }) => phoneDraft && invalidContactPhone(phoneDraft))) {
          return { ...model, issue: { kind: "invalid" } };
        }
        return $.set({
          ...model,
          openPlatformRow: undefined,
          pending: true,
          issue: undefined,
        }).emit(Events.PendingChanged({ pending: true })).run(
          SaveUserButtonProfile.make({
            name: message.name,
            email: $.props.email,
            baseUrl: $.props.baseUrl,
            contacts: model.contacts,
            imageFile: model.imageFile,
            image: model.imageRemoved ? null : $.props.image,
          }).pipe(
            Command.match({
              onSuccess: () => Message.Saved(),
              onFailure: (issue) => Message.Failed({ issue }),
            }),
          ),
        );
      case "Failed":
        return $.set({ ...model, pending: false, issue: message.issue })
          .emit(Events.PendingChanged({ pending: false }));
      case "Saved":
        return $.set({ ...model, pending: false, imageFile: undefined })
          .emit(Events.PendingChanged({ pending: false }))
          .emit(Events.Submit());
    }
  }),
};
