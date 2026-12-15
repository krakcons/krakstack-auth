import { Effect, Redacted, Record, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { decodeOrganizationMetadata, SocialPlatform } from "../../schema.js";
import { authHttpClient } from "../auth-client-api.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import { organizationScope } from "../organization-scope.js";
import { ContactPhoneDraft, invalidContactPhone } from "../contact-methods/phone.js";
import {
  GetActiveAuthOrganization,
  GetAuthOrganizations,
  GetAuthSession,
} from "../auth-provider/index.js";
import {
  organizationMessageFns,
  organizationSwitcherMessages,
} from "../organization-switcher/messages.js";
import { isSlugConflict, prepareProfile, slugify } from "./payload.js";
import { uploadProfileImages } from "./upload.js";
import {
  OrganizationContactGroup,
  OrganizationFormFields,
  OrganizationFormLocale,
  OrganizationFormPropsSchema,
  OrganizationFormSaveFields,
  OrganizationProfileImageDraft,
  OrganizationProfileImageField,
  OrganizationProfileImageFile,
  OrganizationProfileInput,
  OrganizationSummarySchema,
  type OrganizationFormProps,
  type OrganizationProfileFormProps,
  type OrganizationSummary,
} from "./schema.js";

export const profileEditScope = (
  props: OrganizationProfileFormProps,
  provider: Parameters<typeof organizationScope>[1],
) =>
  organizationScope(
    { baseUrl: props.baseUrl, organizationId: props.organization?.id },
    provider,
  );

export const profileEditTarget = (
  props: OrganizationProfileFormProps,
  organizationId: string | undefined,
  active: OrganizationSummary | null,
) =>
  props.organization ??
  (organizationId && active?.id === organizationId ? active : undefined);

export const languages = OrganizationFormLocale.literals;
export const contactGroups = OrganizationContactGroup.literals;
export type ContactGroup = typeof OrganizationContactGroup.Type;

export const formLocale = (locale?: string) =>
  locale?.trim().toLowerCase().split("-")[0] === "fr" ? "fr" : "en";

export const formMessages = (
  props: OrganizationFormProps,
  locale: typeof OrganizationFormLocale.Type,
) =>
  organizationMessageFns(organizationSwitcherMessages(props.messages, locale));

export const contactSpecs = (m: ReturnType<typeof formMessages>) => ({
  emails: {
    add: m.organization_contact_add_email(),
    title: m.organization_contact_email_type(),
    fields: { email: m.organization_contact_email_type() },
  },
  phones: {
    add: m.organization_contact_add_phone(),
    title: m.organization_contact_phone_type(),
    fields: {
      number: m.organization_contact_phone_type(),
      extension: m.organization_contact_extension(),
    },
  },
  websites: {
    add: m.organization_contact_add_website(),
    title: m.organization_contact_website_type(),
    fields: { url: m.organization_contact_url() },
  },
  socials: {
    add: m.organization_contact_add_social(),
    title: m.organization_contact_social_type(),
    fields: {
      url: m.organization_contact_url(),
      platform: m.organization_contact_platform(),
    },
  },
  addresses: {
    add: m.organization_address_add(),
    title: undefined,
    fields: {
      streetAddress: m.organization_address_street(),
      locality: m.organization_address_locality(),
      region: m.organization_address_region(),
      postalCode: m.organization_address_postal_code(),
      country: m.organization_address_country(),
    },
  },
});

const contactFields = {
  emails: ["email"],
  phones: ["number", "extension"],
  websites: ["url"],
  socials: ["url", "platform"],
  addresses: ["streetAddress", "locality", "region", "postalCode", "country"],
} as const satisfies Record<ContactGroup, readonly string[]>;

export const profileFieldName = (
  group: ContactGroup,
  row: number,
  key: string,
) => `${group}.${row}.${key}`;

const Issue = Schema.Literals([
  "name",
  "slug",
  "contacts",
  "failed",
  "slugConflict",
  "imageUpload",
]).annotate({ identifier: "OrganizationFormIssue" });
const SaveIssue = Schema.Literals([
  "failed",
  "slugConflict",
  "imageUpload",
]).annotate({
  identifier: "OrganizationFormSaveIssue",
});

export const OrganizationFormMessage = UiSchema.TaggedEnum({
  InputChanged: {
    fields: Schema.optional(OrganizationFormFields),
    locale: OrganizationFormLocale,
  },
  EditingLocaleChanged: { locale: OrganizationFormLocale },
  ImageChanged: {
    field: OrganizationProfileImageField,
    file: Schema.NullOr(OrganizationProfileImageFile),
  },
  ContactRowChanged: {
    group: OrganizationContactGroup,
    row: Schema.optional(Schema.Number),
  },
  SocialPlatformOpenChanged: { row: Schema.Number, open: Schema.Boolean },
  SocialPlatformPicked: { row: Schema.Number, platform: SocialPlatform },
  PhoneChanged: { row: Schema.Int, draft: ContactPhoneDraft },
  Submitted: { fields: OrganizationFormFields, locale: OrganizationFormLocale },
  Saved: { organization: OrganizationSummarySchema },
  SaveFailed: { issue: SaveIssue },
}).annotate({ identifier: "OrganizationFormMessage" });
const Message = OrganizationFormMessage;

export const OrganizationFormEvent = UiSchema.TaggedEnum({
  PendingChanged: { pending: Schema.Boolean },
  Submit: { organization: OrganizationSummarySchema },
}).annotate({ identifier: "OrganizationFormEvent" });

export const profileSubmission = (
  fields: Readonly<Record<string, string>>,
  locale: typeof OrganizationFormLocale.Type,
) => Message.Submitted({ fields: Redacted.make(fields), locale });

export class SaveOrganizationProfile extends Command.Service<SaveOrganizationProfile>()(
  "auth/SaveOrganizationProfile",
  {
    args: {
      baseUrl: OrganizationFormPropsSchema.fields.baseUrl,
      activateOnCreate: OrganizationFormPropsSchema.fields.activateOnCreate,
      fields: OrganizationFormSaveFields,
    },
    success: Message,
  },
) {
  static live = SaveOrganizationProfile.toLayer(
    ({ baseUrl, activateOnCreate, fields }) =>
      Effect.gen(function* () {
        const { organizationId, name, slug, metadata, images } =
          Redacted.value(fields);
        const { auth, authExtra } = yield* authHttpClient(baseUrl);
        const uploaded = yield* uploadProfileImages(
          authExtra,
          metadata,
          images,
        ).pipe(Effect.option);
        if (uploaded._tag === "None")
          return Message.SaveFailed({ issue: "imageUpload" });
        const details = { name, slug, metadata: uploaded.value };
        let organization =
          organizationId === undefined
            ? yield* auth.organizationCreate({ payload: details })
            : yield* auth.organizationUpdate({
                payload: { organizationId, data: details },
              });
        if (organizationId === undefined && activateOnCreate) {
          const active = yield* auth
            .organizationSetActive({
              payload: { organizationId: organization.id },
            })
            .pipe(Effect.option);
          if (active._tag === "Some" && active.value)
            organization = active.value;
        }
        yield* Effect.all(
          [
            GetAuthSession.invalidate({ baseUrl }),
            GetAuthOrganizations.invalidate({ baseUrl }),
            GetActiveAuthOrganization.invalidate(),
          ],
          { discard: true },
        );
        yield* Effect.sync(notifyAuthChange);
        return Message.Saved({ organization });
      }).pipe(
        Effect.catch((error) =>
          Effect.succeed(
            Message.SaveFailed({
              issue: isSlugConflict(error) ? "slugConflict" : "failed",
            }),
          ),
        ),
      ),
  );
}

const Model = Schema.Struct({
  pending: Schema.Boolean,
  issue: Schema.optional(Issue),
  names: Schema.optional(OrganizationFormFields),
  slug: Schema.optional(Schema.String),
  slugEdited: Schema.optional(Schema.Boolean),
  editingLocale: Schema.optional(OrganizationFormLocale),
  images: Schema.optional(OrganizationProfileImageDraft),
  saved: Schema.optional(OrganizationSummarySchema),
  version: Schema.Number,
  contacts: Schema.optional(
    Schema.Record(
      OrganizationContactGroup,
      Schema.optionalKey(Schema.Array(Schema.Number)),
    ),
  ),
  openSocialPlatformRow: Schema.optional(Schema.Number),
  phones: Schema.optional(Schema.Record(Schema.String, ContactPhoneDraft)),
  socialPlatforms: Schema.optional(
    Schema.Record(Schema.String, SocialPlatform),
  ),
}).annotate({ identifier: "OrganizationFormModel" });
type Model = typeof Model.Type;

export const profileDefaults = (
  organization?: typeof OrganizationSummarySchema.Type,
) => {
  const metadata = decodeOrganizationMetadata(organization?.metadata);
  const emails = [...(metadata.emails ?? [])];
  for (const translation of metadata.translations) {
    if (!translation.contactEmail) continue;
    const { contactEmail: email, locale } = translation;
    if (!emails.some((contact) => contact.email === email)) {
      emails.push({ email, translations: [{ locale, label: "" }] });
    }
  }
  return { ...metadata, emails };
};

export const profileOrganization = (
  props: OrganizationFormProps,
  model: Model,
) =>
  model.saved?.id === props.organization?.id
    ? (model.saved ?? props.organization)
    : props.organization;

export const profileInputChanged = (
  name: string,
  value: string,
  locale: typeof OrganizationFormLocale.Type,
) =>
  Message.InputChanged({
    fields:
      name === "enName" || name === "frName" || name === "slug"
        ? Redacted.make({ [name]: value })
        : undefined,
    locale,
  });

export const profileRows = (
  model: Model,
  defaults: ReturnType<typeof profileDefaults>,
  group: ContactGroup,
) => model.contacts?.[group] ?? defaults[group]?.map((_, index) => index) ?? [];

export const profileIssue = (
  m: ReturnType<typeof formMessages>,
  props: OrganizationFormProps,
  issue?: typeof Issue.Type,
) => {
  if (issue === "imageUpload") return m.organization_logo_upload_error();
  if (issue === "slugConflict") return m.organization_create_slug_conflict();
  if (issue === "contacts") return m.organization_contact_invalid();
  if (issue === "failed")
    return props.organization
      ? m.organization_update_error()
      : m.organization_create_error();
};

export const organizationFormOptions = {
  name: "OrganizationForm",
  props: OrganizationFormPropsSchema,
  model: Model,
  message: Message,
  events: OrganizationFormEvent,
  restore: false,
} as const;

const update: (
  context: Component.Update<
    Model,
    typeof Message.Type,
    typeof OrganizationFormEvent.Type,
    OrganizationFormProps
  >,
  message: typeof Message.Type,
) =>
  | Model
  | Component.Step<
      Model,
      typeof Message.Type,
      typeof OrganizationFormEvent.Type,
      SaveOrganizationProfile
    > = Component.define(organizationFormOptions).update({
  InputChanged: ($, { fields, locale }) => {
    if (!fields || $.model.pending) return $.model;
    const input = Redacted.value(fields);
    if (input.slug !== undefined)
      return $.evolve({ slug: input.slug, slugEdited: true });
    if ($.props.organization || $.model.slugEdited) return $.model;
    const names = {
      ...($.model.names && Redacted.value($.model.names)),
      ...input,
    };
    return $.evolve({
      names: Redacted.make(names),
      slug: slugify(
        names[`${locale}Name`]?.trim() ||
          (names[`${locale === "en" ? "fr" : "en"}Name`] ?? ""),
      ),
    });
  },
  EditingLocaleChanged: ($, { locale }) =>
    $.model.pending ? $.model : $.evolve({ editingLocale: locale }),
  ImageChanged: ($, { field, file }) =>
    $.model.pending
      ? $.model
      : $.evolve({
          images: { ...$.model.images, [field]: file },
          issue: undefined,
        }),
  ContactRowChanged: ($, { group, row }) => {
    if ($.model.pending) return $.model;
    const defaults = profileDefaults(profileOrganization($.props, $.model));
    const current = profileRows($.model, defaults, group);
    const next = Math.max(
      defaults[group]?.length ?? 0,
      ...current.map((id) => id + 1),
    );
    const step = $.evolve({
      contacts: {
        ...$.model.contacts,
        [group]:
          row === undefined
            ? [...current, next]
            : current.filter((id) => id !== row),
      },
    });
    if (group === "phones" && row !== undefined)
      return step.evolve({ phones: Record.remove($.model.phones ?? {}, String(row)) });
    return group === "socials" && row !== undefined
      ? step.evolve({
          socialPlatforms: Record.remove(
            $.model.socialPlatforms ?? {},
            String(row),
          ),
          openSocialPlatformRow:
            $.model.openSocialPlatformRow === row
              ? undefined
              : $.model.openSocialPlatformRow,
        })
      : step;
  },
  SocialPlatformOpenChanged: ($, { row, open }) =>
    $.model.pending || (!open && $.model.openSocialPlatformRow !== row)
      ? $.model
      : $.evolve({ openSocialPlatformRow: open ? row : undefined }),
  SocialPlatformPicked: ($, { row, platform }) =>
    $.model.pending
      ? $.model
      : $.evolve({
          socialPlatforms: { ...$.model.socialPlatforms, [row]: platform },
        }),
  PhoneChanged: ($, { row, draft }) =>
    $.model.pending ? $.model : $.evolve({
      phones: { ...$.model.phones, [row]: draft },
    }),
  Submitted: ($, { fields, locale }) => {
    if ($.model.pending) return $.model;
    const values = Redacted.value(fields);
    const organization = profileOrganization($.props, $.model);
    const defaults = profileDefaults(organization);
    if (Object.values($.model.phones ?? {}).some(invalidContactPhone))
      return $.evolve({ issue: "contacts" });
    const specs = contactSpecs(formMessages($.props, locale));
    const entries = contactGroups.map((group) => [
      group,
      profileRows($.model, defaults, group).flatMap((row) => {
        const draft = group === "phones" ? $.model.phones?.[row] : undefined;
        const savedPhone = defaults.phones?.[row];
        const value = (key: string) => {
          if (group === "phones" && key === "number")
            return draft ? draft.details?.e164 : savedPhone?.number;
          if (group === "phones" && key === "extension")
            return draft ? draft.details?.extension : savedPhone?.extension;
          return values[profileFieldName(group, row, key)]?.trim();
        };
        const attributes = Object.fromEntries(
          contactFields[group].flatMap((key) => {
            const field = value(key);
            return field ? [[key, field]] : [];
          }),
        );
        if (
          !Object.keys(attributes).some(
            (key) => key !== "platform" && key !== "extension",
          )
        )
          return [];
        const translations = languages.flatMap((language) => {
          const label = value(language);
          return label ? [{ locale: language, label }] : [];
        });
        return [
          {
            ...attributes,
            translations: translations.length
              ? translations
              : [{ locale, label: specs[group].add }],
          },
        ];
      }),
    ]);
    const decoded = Schema.decodeUnknownOption(OrganizationProfileInput)({
      enName: values.enName ?? "",
      frName: values.frName ?? "",
      slug: values.slug ?? "",
      ...Object.fromEntries(entries),
    });
    if (decoded._tag === "None") return $.evolve({ issue: "contacts" });
    const prepared = prepareProfile(
      decoded.value,
      locale,
      organization,
      $.model.images,
    );
    if ("issue" in prepared) return $.evolve({ issue: prepared.issue });
    const { baseUrl, activateOnCreate } = $.props;
    return $.evolve({
      pending: true,
      issue: undefined,
      openSocialPlatformRow: undefined,
    })
      .emit(OrganizationFormEvent.PendingChanged({ pending: true }))
      .run(
        SaveOrganizationProfile.make({
          baseUrl,
          ...(activateOnCreate === undefined ? {} : { activateOnCreate }),
          fields: Redacted.make(prepared),
        }),
      );
  },
  Saved: ($, { organization }) =>
    $.evolve({
      saved: $.props.organization ? organization : undefined,
      pending: false,
      names: undefined,
      slug: undefined,
      slugEdited: undefined,
      images: undefined,
      contacts: undefined,
      phones: undefined,
      socialPlatforms: undefined,
      version: $.model.version + 1,
    })
      .emit(OrganizationFormEvent.PendingChanged({ pending: false }))
      .emit(OrganizationFormEvent.Submit({ organization })),
  SaveFailed: ($, { issue }) =>
    $.evolve({ pending: false, issue }).emit(
      OrganizationFormEvent.PendingChanged({ pending: false }),
    ),
});

export const organizationFormBehaviours = {
  init: (): Model => ({ pending: false, version: 0 }),
  update,
};
