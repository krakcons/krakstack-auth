import { Button } from "@/components/effectcn/button";
import { FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { EditingLocaleSwitcher } from "@krak-stack/registry/editing-locale-switcher/html";
import { FileInput } from "@krak-stack/registry/file-input/html";
import { Effect, Redacted, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Field } from "effect/ui/kit";
import { AuthBadRequest, AuthSessionResponse } from "../../auth/schema.js";
import {
  ContactLocale,
  decodeUserMetadata,
  SocialPlatform,
  USER_CONTACT_LIMIT,
} from "../../schema.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import { GetAuthSession } from "../auth-provider/index.js";
import { profileImageSizes } from "../profile-image.js";
import { m as translationsCopy } from "@/paraglide/messages";
import { UserAccountActionError, saveUserProfile } from "./account-actions.js";
import { userContactEmailDefaults } from "./index.js";
import { userButtonMessageFns, userButtonMessages } from "./messages.js";
import { UserButtonPropsSchema } from "./schema.js";
import { userPanel, userTextField } from "./panel.html.js";
import {
  AddContactMethod,
  ContactMethodRow,
  ContactMethodsGroup,
  ContactMethodsSection,
} from "../contact-methods/html.js";
import { contactMethodsClasses } from "../contact-methods/classes.js";

const Group = Schema.Literals([
  "emails",
  "phones",
  "websites",
  "socials",
]).annotate({
  identifier: "ProfileContactGroup",
});
const Column = Schema.Literals([
  "value",
  "extension",
  "platform",
  "label",
]).annotate({
  identifier: "ProfileContactColumn",
});
const Row = Schema.Struct({
  id: Schema.Int,
  value: Schema.String,
  extension: Schema.String,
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
  kind: Schema.Literals(["save", "invalid", "upload"]),
  feedback: Schema.optional(Schema.String),
}).annotate({ identifier: "ProfileSaveFailure" });
const Model = Schema.Struct({
  name: Schema.String,
  contacts: Contacts,
  nextId: Schema.Int,
  imageFile: Schema.optional(ImageFile),
  imageRemoved: Schema.Boolean,
  imageKey: Schema.Int,
  editingLocale: ContactLocale,
  pending: Schema.Boolean,
  issue: Schema.optional(Failure),
}).annotate({ identifier: "UserProfilePanelModel" });
const Message = UiSchema.TaggedEnum({
  Close: {},
  Name: { value: Schema.String },
  Add: { group: Group },
  Remove: { group: Group, id: Schema.Int },
  Edit: { group: Group, id: Schema.Int, column: Column, value: Schema.String },
  Locale: { locale: ContactLocale },
  Image: { file: Schema.optional(ImageFile) },
  RemoveImage: {},
  Submit: { name: Schema.String },
  Failed: { issue: Failure },
  Saved: {},
});
const Events = UiSchema.TaggedEnum({ Closed: {} });
const Props = Schema.Struct({
  baseUrl: UserButtonPropsSchema.fields.baseUrl,
  locale: ContactLocale,
  messages: UserButtonPropsSchema.fields.messages,
  email: Schema.String,
  name: Schema.String,
  image: Schema.String,
  metadata: AuthSessionResponse.fields.user.fields.metadata,
}).annotate({ identifier: "UserProfilePanelProps" });

export class SaveUserButtonProfile extends Command.Service<SaveUserButtonProfile>()(
  "auth/SaveUserButtonProfile",
  {
    args: {
      baseUrl: Props.fields.baseUrl,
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
  static live = this.toLayer(
    ({ baseUrl, email, name, image, imageFile, contacts }) => {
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
          phones: contacts.phones.map((row) => ({
            number: row.value,
            extension: row.extension,
            translations: translations(row),
          })),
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
            feedback:
              error instanceof AuthBadRequest ? error.message : undefined,
          };
        }),
        Effect.andThen(GetAuthSession.invalidate({ baseUrl })),
        Effect.andThen(Effect.sync(notifyAuthChange)),
      );
    },
  );
}

const contactLimit = (group: typeof Group.Type) =>
  USER_CONTACT_LIMIT - (group === "emails" ? 1 : 0);
const blank = (id: number): typeof Row.Type => ({
  id,
  value: "",
  extension: "",
  platform: "linkedin",
  labels: { en: "", fr: "" },
});

export const UserProfilePanel = Html.component({
  name: "UserProfilePanel",
  props: Props,
  model: Model,
  message: Message,
  events: Events,
  restore: false,
}).make({
  init: ({ props }) => {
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
        en:
          contact.translations?.find(({ locale }) => locale === "en")?.label ??
          "",
        fr:
          contact.translations?.find(({ locale }) => locale === "fr")?.label ??
          "",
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
  update: ($, message) => {
    const model = $.model;
    switch (message._tag) {
      case "Close":
        return model.pending ? model : $.emit(Events.Closed());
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
        if (model.pending || !message.name.trim()) return model;
        return $.set({ ...model, pending: true, issue: undefined }).run(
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
        return { ...model, pending: false, issue: message.issue };
      case "Saved":
        return $.set({ ...model, pending: false, imageFile: undefined }).emit(
          Events.Closed(),
        );
    }
  },
  view: (h, model) => {
    const m = userButtonMessageFns(
      userButtonMessages(h.props.messages, h.props.locale),
    );
    const issue =
      model.issue?.kind === "invalid"
        ? m.user_contact_validation_error()
        : model.issue?.kind === "upload"
          ? m.user_profile_image_upload_error()
          : model.issue?.kind === "save"
            ? model.issue.feedback || m.user_form_update_error()
            : null;
    const group = (
      type: typeof Group.Type,
      title: string,
      label: string,
      add: string,
    ) =>
      ContactMethodsGroup(
        h,
        title,
        type === "emails" &&
          h.div.class(contactMethodsClasses.primary).children(
            userTextField(h, m.user_contact_primary(), {
              name: "primary-email",
              value: h.props.email,
              readonly: "",
              type: "email",
            }),
          ),
        ...model.contacts[type].map((row) => {
          const edit = (column: typeof Column.Type) => (value: string) =>
            Message.Edit({ group: type, id: row.id, column, value });
          return ContactMethodRow(
            h,
            {
              key: String(row.id),
              removeLabel: m.user_contact_remove(),
              remove: Message.Remove({ group: type, id: row.id }),
              disabled: model.pending,
            },
            userTextField(
              h,
              label,
              {
                name: `${type}-${row.id}-value`,
                value: row.value,
                type:
                  type === "emails"
                    ? "email"
                    : type === "phones"
                      ? "tel"
                      : "url",
              },
              { onInput: edit("value"), disabled: model.pending },
            ),
            type === "phones" &&
              userTextField(
                h,
                m.user_contact_extension(),
                { name: `${type}-${row.id}-extension`, value: row.extension },
                { onInput: edit("extension"), disabled: model.pending },
              ),
            type === "socials" &&
              Field(h, {
                props: { disabled: model.pending },
                view: (field) =>
                  FieldRoot(h, field).children(
                    FieldLabel(h, field).children(m.user_contact_platform()),
                    field
                      .control(
                        h.select
                          .class(inputVariants())
                          .on("change", ({ value }) => edit("platform")(value)),
                      )
                      .children(
                        SocialPlatform.literals.map((platform) =>
                          h.option
                            .attrs({
                              value: platform,
                              selected:
                                row.platform === platform ? "" : undefined,
                            })
                            .children(platform),
                        ),
                      ),
                  ),
              }),
            userTextField(
              h,
              m.user_contact_label(),
              {
                name: `${type}-${row.id}-label`,
                value: row.labels[model.editingLocale],
              },
              { onInput: edit("label"), disabled: model.pending },
            ),
          );
        }),
        AddContactMethod(h, {
          label: add,
          add: Message.Add({ group: type }),
          disabled:
            model.pending || model.contacts[type].length >= contactLimit(type),
        }),
      );
    return userPanel(h, {
      title: m.user_form_title(),
      description: m.user_form_description(),
      closeLabel: m.user_account_cancel(),
      close: model.pending ? undefined : Message.Close(),
      children: h.form
        .class("grid gap-4")
        .attr("aria-busy", model.pending ? "true" : "false")
        .on("submit", ({ fields }) =>
          Message.Submit({ name: fields.name ?? "" }),
        )
        .children(
          h.h3.class("font-medium").children(m.user_profile_title()),
          h.p
            .class("text-muted-foreground text-sm")
            .children(m.user_profile_description()),
          h.fieldset
            .attrs({ disabled: model.pending ? "" : undefined })
            .children(
              h.label
                .class("mb-2 block text-sm font-medium")
                .attr("for", h.id("profile-image"))
                .children(m.user_profile_photo_upload_label()),
              FileInput(h, {
                key: `profile-image-${model.imageKey}`,
                props: {
                  id: h.id("profile-image"),
                  name: "image",
                  title: m.user_profile_photo_upload_label(),
                  accept: "image/*",
                  canClear: !model.pending,
                  file: model.imageFile && Redacted.value(model.imageFile),
                  image: {
                    alt: "",
                    width: profileImageSizes.icon.width,
                    height: profileImageSizes.icon.height,
                    src: model.imageRemoved
                      ? undefined
                      : (h.props.image ?? undefined),
                  },
                  locale: h.props.locale,
                },
                onEmit: (event) => {
                  if (model.pending) return;
                  if (event._tag === "Change")
                    return Message.Image({ file: event.file });
                  if (event._tag === "Clear") return Message.RemoveImage();
                },
              }),
              h.p.class("text-muted-foreground mt-2 text-xs").children(
                translationsCopy.profile_image_size_hint(
                  {
                    width: String(profileImageSizes.icon.suggestedWidth),
                    height: String(profileImageSizes.icon.suggestedHeight),
                  },
                  { locale: h.props.locale },
                ),
              ),
            ),
          userTextField(
            h,
            m.user_form_name_label(),
            {
              name: "name",
              value: model.name,
              required: "",
              autocomplete: "name",
            },
            {
              disabled: model.pending,
              onInput: (value) => Message.Name({ value }),
            },
          ),
          h.hr.class("border-border"),
          ContactMethodsSection(
            h,
            {
              title: m.user_contact_title(),
              description: m.user_contact_description(),
              localeControl: EditingLocaleSwitcher(h, {
                props: {
                  value: model.editingLocale,
                  locales: ["en", "fr"],
                  locale: h.props.locale,
                },
                onEmit: ({ value }) =>
                  !model.pending && (value === "en" || value === "fr")
                    ? Message.Locale({ locale: value })
                    : undefined,
              }),
            },
            group(
              "emails",
              m.user_contact_email_type(),
              m.user_contact_email_type(),
              m.user_contact_add_email(),
            ),
            group(
              "phones",
              m.user_contact_phone_type(),
              m.user_contact_phone_type(),
              m.user_contact_add_phone(),
            ),
            group(
              "websites",
              m.user_contact_website_type(),
              m.user_contact_url(),
              m.user_contact_add_website(),
            ),
            group(
              "socials",
              m.user_contact_social_type(),
              m.user_contact_url(),
              m.user_contact_add_social(),
            ),
          ),
          issue &&
            h.p
              .attr("role", "alert")
              .class("text-destructive text-sm")
              .children(issue),
          Button(h, {
            props: { type: "submit", disabled: model.pending },
          }).children(m.user_form_submit()),
        ),
    });
  },
});
