import type { OAuthConsentCopy } from "./schema.js";

type Description = (input: { clientName: string; email?: string }) => string;
export type OAuthConsentMessages = Required<
  Omit<
    OAuthConsentCopy,
    "description" | "descriptionWithEmail" | "notice" | "permissions"
  >
> &
  Pick<OAuthConsentCopy, "notice" | "permissions"> & {
    readonly description: Description;
  };

const defaults = {
  en: {
    title: "Authorize application",
    description: "{clientName} is requesting access to your account.",
    descriptionWithEmail: "{clientName} is requesting access to {email}.",
    requestedScopes: "What this app can do",
    allow: "Authorize",
    deny: "Deny",
    error:
      "We couldn’t complete your request. Try again, or reconnect from the app if the problem persists.",
    invalidRequest:
      "This authorization request is invalid or incomplete. Start again from your application.",
    organizationLabel: "Organization",
    organizationPlaceholder: "Choose an organization",
    organizationUnavailable:
      "No organizations are available for this connection.",
    organizationNotice: "Access is limited to this organization.",
    notice: "Only connect applications you trust. You can revoke access later.",
    permissions: {
      "mcp:read": { title: "Read data you can access" },
      "mcp:write": { title: "Edit data you can change" },
      offline_access: {
        title: "Background access",
        description: "This app can stay connected even after you sign out.",
      },
      openid: { title: "Verify your identity" },
      profile: { title: "View your name and profile picture" },
      email: { title: "View your email address" },
    },
  },
  fr: {
    title: "Autoriser l'application",
    description: "{clientName} demande l'accès à votre compte.",
    descriptionWithEmail: "{clientName} demande l'accès à {email}.",
    requestedScopes: "Ce que cette application peut faire",
    allow: "Autoriser",
    deny: "Refuser",
    error:
      "Impossible de terminer votre demande. Réessayez ou, si le problème persiste, relancez la connexion depuis l’application.",
    invalidRequest:
      "Cette demande d'autorisation est invalide ou incomplète. Recommencez depuis votre application.",
    organizationLabel: "Organisation",
    organizationPlaceholder: "Choisissez une organisation",
    organizationUnavailable:
      "Aucune organisation n’est disponible pour cette connexion.",
    organizationNotice: "L’accès est limité à cette organisation.",
    notice:
      "Connectez uniquement des applications de confiance. Vous pourrez révoquer l'accès plus tard.",
    permissions: {
      "mcp:read": { title: "Lire les données auxquelles vous avez accès" },
      "mcp:write": { title: "Modifier les données que vous pouvez changer" },
      offline_access: {
        title: "Accès en arrière-plan",
        description:
          "Cette application peut rester connectée même après votre déconnexion.",
      },
      openid: { title: "Vérifier votre identité" },
      profile: { title: "Consulter votre nom et votre photo de profil" },
      email: { title: "Consulter votre adresse courriel" },
    },
  },
} satisfies Record<"en" | "fr", OAuthConsentCopy>;

export const resolveConsentMessages = (
  locale: "en" | "fr",
  overrides?: OAuthConsentCopy,
  describe?: Description,
) => {
  const copy = { ...defaults[locale], ...overrides };
  const permissions: NonNullable<OAuthConsentMessages["permissions"]> = {
    ...defaults[locale].permissions,
    ...overrides?.permissions,
  };
  return {
    ...copy,
    permissions,
    description:
      describe ??
      (({ clientName, email }) =>
        (email ? copy.descriptionWithEmail : copy.description).replace(
          /\{(clientName|email)\}/g,
          (_, key: string) =>
            key === "clientName" ? clientName : (email ?? ""),
        )),
    backgroundAccess:
      permissions.offline_access?.description ??
      defaults[locale].permissions.offline_access.description,
  } satisfies OAuthConsentMessages & { backgroundAccess: string };
};
