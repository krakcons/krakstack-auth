import { Option, Schema } from "effect";
import { decodeOrganizationMetadata } from "../../schema.js";
import type {
  OrganizationProfileInput,
  OrganizationProfileImageDraft,
  OrganizationSummarySchema,
} from "./schema.js";

export const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const JsonRecord = Schema.Record(Schema.String, Schema.Json).annotate({
  identifier: "OrganizationProfileMetadata",
});
const ProfileMetadata = Schema.Union([JsonRecord, Schema.fromJsonString(JsonRecord)]);
export const prepareProfile = (
  input: typeof OrganizationProfileInput.Type,
  locale: "en" | "fr",
  organization?: typeof OrganizationSummarySchema.Type,
  images?: typeof OrganizationProfileImageDraft.Type,
) => {
  const names = { en: input.enName.trim(), fr: input.frName.trim() };
  const name = names[locale] || names[locale === "en" ? "fr" : "en"];
  if (!name) return { issue: "name" } as const;
  const slug = (input.slug.trim() || slugify(name)).toLowerCase();
  if (!slug) return { issue: "slug" } as const;
  const existing = Option.getOrElse(
    Schema.decodeUnknownOption(ProfileMetadata)(organization?.metadata),
    () => ({}),
  );
  const { translations, ...existingContacts } = decodeOrganizationMetadata(organization?.metadata);
  const { emails, phones, websites, socials, addresses } = input;
  const localized = <T extends { translations: ReadonlyArray<{ locale: string }> }>(
    values: ReadonlyArray<T> | undefined,
    language: string,
  ) =>
    values?.find(({ translations }) => translations.some(({ locale }) => locale === language)) ??
    values?.[0];
  const localizedLocation = (language: string) => {
    const address = localized(addresses ?? existingContacts.addresses, language);
    return address
      ? [
          address.streetAddress,
          [address.locality, address.region, address.postalCode].filter(Boolean).join(" "),
          address.country,
        ]
          .filter(Boolean)
          .join(", ")
      : undefined;
  };
  const metadata = Schema.decodeSync(JsonRecord)({
    ...existing,
    ...(emails === undefined ? {} : { emails }),
    ...(phones === undefined ? {} : { phones }),
    ...(websites === undefined ? {} : { websites }),
    ...(socials === undefined ? {} : { socials }),
    ...(addresses === undefined ? {} : { addresses }),
    translations: (["en", "fr"] as const).flatMap((language) =>
      names[language]
        ? [
            {
              ...translations.find((translation) => translation.locale === language),
              locale: language,
              name: names[language],
              ...(emails === undefined
                ? {}
                : { contactEmail: localized(emails, language)?.email ?? null }),
              ...(addresses === undefined || !localizedLocation(language)
                ? {}
                : { location: localizedLocation(language) }),
            },
          ]
        : [],
    ),
  });
  return { name, slug, metadata, organizationId: organization?.id, images };
};

const Failure = Schema.Struct({
  code: Schema.optional(Schema.String),
  message: Schema.optional(Schema.String),
}).annotate({ identifier: "OrganizationProfileFailure" });

export const isSlugConflict = (cause: unknown) => {
  const decoded = Schema.decodeUnknownOption(Failure)(cause);
  return (
    decoded._tag === "Some" &&
    [decoded.value.code, decoded.value.message].some((value) =>
      value?.toLowerCase().replaceAll("_", " ").includes("organization already exists"),
    )
  );
};
