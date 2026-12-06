import { Button } from "@/components/effectcn/button";
import {
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectLabel,
  SelectPopup,
  SelectPositioner,
  SelectTrigger,
  SelectValue,
} from "@/components/effectcn/select";
import { EditingLocaleSwitcher } from "@krak-stack/registry/editing-locale-switcher/html";
import { FileInput } from "@krak-stack/registry/file-input/html";
import { Redacted, Schema } from "effect";
import { Component, UiSchema, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Select } from "effect/ui/kit";
import { SocialPlatform } from "../../schema.js";
import { profileImageSizeHint, profileImageSizes } from "../profile-image.js";
import { userTextField } from "../user-button/panel.html.js";
import {
  AddContactMethod,
  ContactMethodRow,
  ContactMethodsGroup,
  ContactMethodsSection,
} from "../contact-methods/html.js";
import { contactMethodsClasses } from "../contact-methods/classes.js";
import { GetAuthSession } from "../auth-provider/index.js";
import {
  selfServiceHtmlIdentity,
  selfServiceQueries,
  selfServiceReads,
} from "../user-button/self-service.html.js";
import { UserProfileFormPropsSchema } from "./schema.js";

import {
  Column,
  Group,
  Message,
  SaveUserButtonProfile,
  contactLimit,
  socialPlatforms,
  userProfileCopy,
  userProfileIssue,
  userProfileFormOptions,
  userProfileFormBehaviours,
} from "./index.js";
export type { UserProfileFormProps } from "./schema.js";
export { SaveUserButtonProfile } from "./index.js";

export const UserProfileFormFields = Html.component(userProfileFormOptions).make({
  ...userProfileFormBehaviours,
  view: (h, model) => {
    const m = userProfileCopy(h.props);
    const issue = userProfileIssue(model.issue, m);
    const group = (type: typeof Group.Type, title: string, label: string, add: string) =>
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
                type: type === "emails" ? "email" : type === "phones" ? "tel" : "url",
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
              Select(h, {
                key: `platform-${row.id}`,
                props: {
                  disabled: model.pending,
                  open: model.openPlatformRow === row.id,
                  items: socialPlatforms,
                  value: row.platform,
                  alignItemWithTrigger: false,
                  sideOffset: 4,
                },
                onEmit: {
                  RequestedOpen: () => Message.PlatformOpenChanged({ id: row.id, open: true }),
                  RequestedClose: () => Message.PlatformOpenChanged({ id: row.id, open: false }),
                  Picked: ({ value }) =>
                    Schema.is(SocialPlatform)(value) ? edit("platform")(value) : undefined,
                  Settled: () => undefined,
                },
                view: (select) =>
                  h.div.class("min-w-0").children(
                    SelectLabel(h, select).children(m.user_contact_platform()),
                    SelectTrigger(h, select, {
                      class: "w-full min-w-0",
                    }).children(SelectValue(h, select), SelectIcon(h, select)),
                    SelectPositioner(h, select, {
                      class: "overflow-visible border-0 bg-transparent p-0",
                    }).children(
                      SelectPopup(h, select).children(
                        socialPlatforms.map(({ value, label }) =>
                          SelectItem(h, select, { value }).children(
                            SelectItemText(h, select).children(label),
                            SelectItemIndicator(h, select, { value }),
                          ),
                        ),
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
          disabled: model.pending || model.contacts[type].length >= contactLimit(type),
        }),
      );
    return h.form
        .class("grid gap-4")
        .attr("novalidate", "")
        .attr("aria-busy", model.pending ? "true" : "false")
        .on("submit", ({ fields }) => Message.Submit({ name: fields.name ?? "" }))
        .children(
          h.fieldset.attrs({ disabled: model.pending ? "" : undefined }).children(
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
                  src: model.imageRemoved ? undefined : (h.props.image ?? undefined),
                },
                locale: h.props.locale,
              },
              onEmit: (event) => {
                if (model.pending) return;
                if (event._tag === "Change") return Message.Image({ file: event.file });
                if (event._tag === "Clear") return Message.RemoveImage();
              },
            }),
            h.p
              .class("text-muted-foreground mt-2 text-xs")
              .children(
                profileImageSizeHint(
                  h.props.locale,
                  profileImageSizes.icon.suggestedWidth,
                  profileImageSizes.icon.suggestedHeight,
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
          issue && h.p.attr("role", "alert").class("text-destructive text-sm").children(issue),
          Button(h, {
            props: { type: "submit", disabled: model.pending },
          }).children(m.user_form_submit()),
        );
  },
});

const Events = UiSchema.TaggedEnum({ Closed: {} });
const HostMessage = UiSchema.TaggedEnum({ Close: {} });

export const UserProfileForm = Html.component({
  name: "SignedInUserProfileForm",
  props: UserProfileFormPropsSchema,
  model: Schema.Null,
  message: HostMessage,
  events: Events,
  reads: selfServiceReads,
  queries: selfServiceQueries,
})
  .make({
    init: () => null,
    update: ($) => $.emit(Events.Closed()),
    view: (h) => {
      const identity = selfServiceHtmlIdentity(h.props, h.reads, h.queries.session);
      if (!identity) return View.text("");
      const { key, ...props } = identity;
      return UserProfileFormFields(h, {
        key,
        props,
        onEmit: (event) => event._tag === "Closed" ? HostMessage.Close() : undefined,
      });
    },
  })
  .pipe(Component.provide([GetAuthSession.live, SaveUserButtonProfile.live]));
