import { Button } from "@/components/effectcn/button";
import { FieldError, FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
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
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { EditingLocaleSwitcher } from "@krak-stack/registry/editing-locale-switcher/html";
import { contactPhoneDraft } from "../contact-methods/phone.js";
import { contactPhoneField } from "../contact-methods/phone.html.js";
import { FileInput } from "@krak-stack/registry/file-input/html";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Field, Select } from "effect/ui/kit";
import { SocialPlatform } from "../../schema.js";
import {
  AuthProviderState,
  GetActiveAuthOrganization,
  type AuthProviderSharedState,
} from "../auth-provider/index.js";
import {
  AddContactMethod,
  ContactMethodRow,
  ContactMethodsGroup,
  ContactMethodsSection,
} from "../contact-methods/html.js";
import { profileImageSizeHint, profileImageSizes } from "../profile-image.js";
import { assetUrl } from "../utils.js";
import { organizationFormClasses as classes } from "./classes.js";
import {
  OrganizationFormEvent,
  OrganizationFormMessage as Message,
  SaveOrganizationProfile,
  contactGroups,
  contactSpecs,
  formLocale,
  formMessages,
  languages,
  organizationFormBehaviours,
  organizationFormOptions,
  profileDefaults,
  profileEditScope,
  profileEditTarget,
  profileFieldName as fieldName,
  profileInputChanged,
  profileIssue,
  profileOrganization,
  profileRows,
  profileSubmission,
  type ContactGroup,
} from "./index.js";
import {
  OrganizationProfileFormPropsSchema,
  type OrganizationProfileFormProps,
  type OrganizationProfileImageField,
} from "./schema.js";

const socialPlatformItems = SocialPlatform.literals.map((value) => ({
  value,
  label: value,
}));

export { SaveOrganizationProfile };
export type { OrganizationProfileFormProps } from "./schema.js";

export const OrganizationForm = Html.component({
  ...organizationFormOptions,
  reads: { localeConfig: krakstackLocaleRead },
}).make({
  ...organizationFormBehaviours,
  view: (h, model) => {
    const { baseUrl } = h.props;
    const locale = formLocale(h.props.locale ?? h.reads.localeConfig?.locale);
    const m = formMessages(h.props, locale);
    const editingLocale = model.editingLocale ?? locale;
    const organization = profileOrganization(h.props, model);
    const defaults = profileDefaults(organization);
    const { translations } = defaults;
    const issue = profileIssue(m, h.props, model.issue);
    const field = (
      name: string,
      label: string,
      value: string,
      error?: string,
      type = "text",
    ) =>
      Field(h, {
        key: name,
        props: { invalid: Boolean(error), disabled: model.pending },
        view: (field) =>
          FieldRoot(h, field).children(
            FieldLabel(h, field).children(label),
            field.control(
              h.input
                .class(inputVariants())
                .attrs({ name, value, type })
                .on("input", ({ value }) =>
                  profileInputChanged(name, value, locale),
                ),
            ),
            error && FieldError(h, field)?.children(error),
          ),
      });
    const image = (
      name: typeof OrganizationProfileImageField.Type,
      label: string,
      stored: string | null | undefined,
    ) => {
      const draft = model.images?.[name];
      const source = draft === undefined ? assetUrl(stored, baseUrl) : "";
      const size = name.endsWith("Logo")
        ? profileImageSizes.logo
        : profileImageSizes.icon;
      return h.fieldset
        .key(name)
        .attrs({ disabled: model.pending ? "" : undefined })
        .children(
          h.label
            .class("mb-2 block text-sm font-medium")
            .attr("for", h.id(name))
            .children(label),
          FileInput(h, {
            key: `${name}-${draft === null ? "clear" : "image"}`,
            props: {
              id: h.id(name),
              name,
              title: label,
              accept: "image/*",
              canClear: !model.pending,
              file: draft ? Redacted.value(draft) : undefined,
              image: {
                alt: "",
                width: size.width,
                height: size.height,
                src: source || undefined,
              },
              locale,
            },
            onEmit: (event) => {
              if (model.pending) return;
              if (event._tag === "Change")
                return Message.ImageChanged({
                  field: name,
                  file: event.file,
                });
              if (event._tag === "Clear")
                return Message.ImageChanged({
                  field: name,
                  file: null,
                });
            },
          }),
          h.p
            .class("text-muted-foreground mt-2 text-xs")
            .children(
              profileImageSizeHint(
                locale,
                size.suggestedWidth,
                size.suggestedHeight,
              ),
            ),
        );
    };
    const specs = contactSpecs(m);
    const rows = (group: ContactGroup) => profileRows(model, defaults, group);
    const contactRows = (group: ContactGroup) => {
      const { add, fields: attributes, title } = specs[group];
      const existing = rows(group);
      return ContactMethodsGroup(
        h,
        title,
        ...existing.map((row) => {
          const initial = defaults[group]?.[row];
          const phone = defaults.phones?.[row];
          const values = Schema.decodeUnknownOption(
            Schema.Record(Schema.String, Schema.Unknown),
          )(initial);
          return ContactMethodRow(
            h,
            {
              key: `${group}-${row}`,
              removeLabel: m.organization_contact_remove(),
              remove: Message.ContactRowChanged({
                group,
                row,
              }),
              disabled: model.pending,
            },
            group === "phones" && contactPhoneField(h, `phone-${row}`, {
              draft: model.phones?.[row] ?? contactPhoneDraft(phone?.number ?? "", phone?.extension ?? ""),
              label: m.organization_contact_phone_type(),
              locale,
              disabled: model.pending,
            }, (draft) => Message.PhoneChanged({ row, draft })),
            ...Object.entries(group === "phones" ? {} : attributes).map(([key, label]) => {
              const name = fieldName(group, row, key);
              const raw =
                values._tag === "Some" ? values.value[key] : undefined;
              const value = Schema.is(Schema.String)(raw) ? raw : "";
              return key === "platform"
                ? Select(h, {
                    key: name,
                    props: {
                      name,
                      disabled: model.pending,
                      open: model.openSocialPlatformRow === row,
                      value:
                        model.socialPlatforms?.[row] ??
                        (Schema.is(SocialPlatform)(value) ? value : "facebook"),
                      items: socialPlatformItems,
                      alignItemWithTrigger: false,
                      sideOffset: 4,
                    },
                    onEmit: {
                      RequestedOpen: () =>
                        Message.SocialPlatformOpenChanged({ row, open: true }),
                      RequestedClose: () =>
                        Message.SocialPlatformOpenChanged({ row, open: false }),
                      Picked: ({ value }) =>
                        Schema.is(SocialPlatform)(value)
                          ? Message.SocialPlatformPicked({
                              row,
                              platform: value,
                            })
                          : undefined,
                      Settled: () => undefined,
                    },
                    view: (select) =>
                      h.div.class("min-w-0").children(
                        SelectLabel(h, select).children(label),
                        SelectTrigger(h, select, {
                          class: "w-full min-w-0",
                        }).children(
                          SelectValue(h, select),
                          SelectIcon(h, select),
                        ),
                        SelectPositioner(h, select).children(
                          SelectPopup(h, select).children(
                            socialPlatformItems.map(({ value, label }) =>
                              SelectItem(h, select, { value }).children(
                                SelectItemText(h, select).children(label),
                                SelectItemIndicator(h, select, { value }),
                              ),
                            ),
                          ),
                        ),
                      ),
                  })
                : field(
                    name,
                    label,
                    value,
                    undefined,
                    key === "email" ? "email" : key === "url" ? "url" : "text",
                  );
            }),
            ...languages.map((language) =>
              h.div
                .key(language)
                .class(language === editingLocale ? "contents" : "hidden")
                .children(
                  field(
                    fieldName(group, row, language),
                    m.organization_contact_label(),
                    initial?.translations.find(
                      ({ locale }) => locale === language,
                    )?.label ?? "",
                  ),
                ),
            ),
          );
        }),
        AddContactMethod(h, {
          label: add,
          add: Message.ContactRowChanged({
            group,
          }),
          disabled: model.pending,
        }),
      ).key(group);
    };
    const form = h.form
      .key(`profile-${model.version}`)
      .class(classes.form)
      .attr("novalidate", "")
      .on("submit", ({ fields }) => profileSubmission(fields, locale))
      .children(
        // Hidden fields stay mounted and enabled so both language drafts are submitted.
        languages.map((language) => {
          const translation = translations.find(
            ({ locale }) => locale === language,
          );
          return h.fieldset
            .key(language)
            .class(language === editingLocale ? "contents" : "hidden")
            .children(
              field(
                `${language}Name`,
                m.organization_translation_name(),
                translation?.name ??
                  (language === "en" ? (organization?.name ?? "") : ""),
                language === editingLocale && model.issue === "name"
                  ? m.organization_name_required()
                  : undefined,
              ),
              image(
                `${language}Logo`,
                m.organization_logo(),
                translation?.logo,
              ),
              image(
                `${language}Icon`,
                m.organization_icon(),
                translation?.icon,
              ),
            );
        }),
        h.hr.class("my-2 border-border"),
        field(
          "slug",
          m.organization_slug(),
          model.slug ?? organization?.slug ?? "",
          model.issue === "slug" ? m.organization_slug_required() : undefined,
        ),
        h.hr.class("my-2 border-border"),
        ContactMethodsSection(
          h,
          { title: m.organization_contact() },
          ...contactGroups
            .filter((group) => group !== "addresses")
            .map(contactRows),
        ),
        h.hr.class("my-2 border-border"),
        ContactMethodsSection(
          h,
          { title: m.organization_address() },
          contactRows("addresses"),
        ),
        issue &&
          h.p
            .attr("role", "alert")
            .class("text-destructive text-sm")
            .children(issue),
        Button(h, {
          props: { type: "submit", disabled: model.pending },
          loading: model.pending,
        }).children(
          organization ? m.organization_save() : m.organization_create_title(),
        ),
      );
    return h.div.class("grid gap-4").children(
      h.div.class("w-fit").children(
        EditingLocaleSwitcher(h, {
          props: { value: editingLocale, locales: languages, locale },
          onEmit: ({ value }) =>
            value === "en" || value === "fr"
              ? Message.EditingLocaleChanged({ locale: value })
              : undefined,
        }),
      ),
      form,
    );
  },
});

export const OrganizationFormLive = OrganizationForm.pipe(
  Component.provide(SaveOrganizationProfile.live),
);

const editScope = (
  props: OrganizationProfileFormProps,
  auth?: AuthProviderSharedState,
) =>
  profileEditScope(props, {
    baseUrl: auth?.baseUrl,
    session: auth
      ? AsyncResult.getOrElse(
          AsyncResult.map(auth.session, Redacted.value),
          () => null,
        )
      : null,
  });

export const OrganizationProfileForm = Html.component({
  name: "OrganizationProfileForm",
  props: OrganizationProfileFormPropsSchema,
  model: Schema.Null,
  events: OrganizationFormEvent,
  message: OrganizationFormEvent,
  reads: {
    auth: { owner: AuthProviderState, optional: true },
    locale: krakstackLocaleRead,
  },
  queries: {
    active: {
      query: GetActiveAuthOrganization,
      args: ({ props, reads }) => {
        if (props.organization) return;
        const { baseUrl, organizationId } = editScope(props, reads.auth);
        if (organizationId) return { baseUrl, organizationId };
      },
      dropPrevious: true,
      restore: false,
    },
  },
  restore: false,
})
  .make({
    init: () => null,
    update: {
      PendingChanged: ($, event) => $.set($.model).emit(event),
      Submit: ($, event) => $.set($.model).emit(event),
    },
    view: (h) => {
      const { baseUrl, organizationId, source } = editScope(
        h.props,
        h.reads.auth,
      );
      const organization = profileEditTarget(
        h.props,
        organizationId,
        AsyncResult.getOrElse(h.queries.active, () => null),
      );
      if (!organization) return View.text("");
      return OrganizationFormLive(h, {
        key: JSON.stringify([
          baseUrl,
          organization.id,
          source?.session?.user.id,
        ]),
        props: {
          ...h.props,
          baseUrl,
          organization,
          locale:
            h.props.locale ?? h.reads.locale?.locale ?? h.reads.auth?.locale,
        },
        onEmit: (event) => event,
      });
    },
  })
  .pipe(Component.provide(GetActiveAuthOrganization.live));
