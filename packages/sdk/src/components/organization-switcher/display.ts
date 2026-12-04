import {
  decodeOrganizationMetadata,
  type OrganizationLocale,
} from "@krak-stack/auth/schema";
import { assetUrl } from "../utils.js";
import { getLocale, type organizationMessageFns } from "./messages.js";
import type { OrganizationSummary } from "./schema.js";

export const currentOrganizationLocale = (): OrganizationLocale =>
  getLocale() === "fr" ? "fr" : "en";

export const parseOrganizationMetadata = decodeOrganizationMetadata;

const findOrganizationTranslation = (
  organization: OrganizationSummary,
  locale = currentOrganizationLocale(),
) => {
  const translations = parseOrganizationMetadata(
    organization.metadata,
  ).translations;

  return (
    translations.find((translation) => translation.locale === locale) ??
    translations.find((translation) => translation.locale === "en") ??
    translations[0]
  );
};

export const organizationDisplay = (
  organization: OrganizationSummary | null,
  m: ReturnType<typeof organizationMessageFns>,
  baseUrl?: string,
  locale?: OrganizationLocale,
) => {
  const translation = organization
    ? findOrganizationTranslation(organization, locale)
    : undefined;

  return {
    name:
      translation?.name ||
      organization?.name ||
      m.organization_switcher_label(),
    subtitle: organization?.slug ?? "",
    image: assetUrl(translation?.icon || translation?.logo, baseUrl),
  };
};

export const organizationSwitcherSubtitle = (
  organization: OrganizationSummary | null,
  subtitle: string,
  m: ReturnType<typeof organizationMessageFns>,
) =>
  organization?.userId
    ? `${m.organization_switcher_personal()} · ${subtitle}`
    : subtitle;
