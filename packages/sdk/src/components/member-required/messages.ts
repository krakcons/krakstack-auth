import { Schema } from "effect";

export const defaultMessages = {
  en: {
    member_required_title: "Organization access required",
    member_required_description: "You need organization access to continue.",
    member_required_org_description:
      "You do not have access to this organization.",
    member_required_no_permission:
      "Your account is signed in, but it does not have access to this organization.",
    member_required_invite_found:
      "You have a pending invitation to {organization}. Accept it to continue.",
    member_required_invite_expired:
      "Your invitation to {organization} has expired. Contact the organization administrator for a new invitation.",
    member_required_accept_invite: "Accept invitation",
    member_required_accepting_invite: "Accepting...",
    member_required_accept_error: "Could not accept the invitation.",
    member_required_contact: "Contact the organization administrator",
    member_required_support_email: "Contact email",
    member_required_contact_description:
      "If you need access, ask the organization administrator to check your account or send you an invitation.",
    member_required_copy_email: "Copy email",
    member_required_copied_email: "Copied email",
    member_required_signed_in_as: "You’re signed in as {email}.",
    member_required_switch_account: "Switch account",
    member_required_switch_error:
      "We couldn’t sign you out. Try switching accounts again.",
    member_required_loading: "Checking organization access…",
  },
  fr: {
    member_required_title: "Accès à l'organisation requis",
    member_required_description:
      "Vous devez disposer d'un accès à l'organisation pour continuer.",
    member_required_org_description:
      "Vous n’avez pas accès à cette organisation.",
    member_required_no_permission:
      "Votre compte est connecté, mais il ne dispose pas d'un accès à cette organisation.",
    member_required_invite_found:
      "Vous avez une invitation en attente pour {organization}. Acceptez-la pour continuer.",
    member_required_invite_expired:
      "Votre invitation pour {organization} a expiré. Contactez l'administrateur de l'organisation pour obtenir une nouvelle invitation.",
    member_required_accept_invite: "Accepter l'invitation",
    member_required_accepting_invite: "Acceptation...",
    member_required_accept_error: "Impossible d'accepter l'invitation.",
    member_required_contact: "Contacter l’administrateur de l’organisation",
    member_required_support_email: "Courriel de contact",
    member_required_contact_description:
      "Si vous avez besoin d’un accès, demandez à l’administrateur de l’organisation de vérifier votre compte ou de vous envoyer une invitation.",
    member_required_copy_email: "Copier l'e-mail",
    member_required_copied_email: "E-mail copié",
    member_required_signed_in_as: "Vous êtes connecté avec l’adresse {email}.",
    member_required_switch_account: "Changer de compte",
    member_required_switch_error:
      "Nous n’avons pas pu vous déconnecter. Réessayez de changer de compte.",
    member_required_loading: "Vérification de l’accès à l’organisation…",
  },
} as const;

type MemberRequiredLabels = Record<
  keyof (typeof defaultMessages)["en"],
  string
>;

const optionalLabel = Schema.optional(Schema.String);
export const MemberRequiredMessagesSchema = Schema.Struct({
  member_required_title: optionalLabel,
  member_required_description: optionalLabel,
  member_required_org_description: optionalLabel,
  member_required_no_permission: optionalLabel,
  member_required_invite_found: optionalLabel,
  member_required_invite_expired: optionalLabel,
  member_required_accept_invite: optionalLabel,
  member_required_accepting_invite: optionalLabel,
  member_required_accept_error: optionalLabel,
  member_required_contact: optionalLabel,
  member_required_support_email: optionalLabel,
  member_required_contact_description: optionalLabel,
  member_required_copy_email: optionalLabel,
  member_required_copied_email: optionalLabel,
  member_required_signed_in_as: optionalLabel,
  member_required_switch_account: optionalLabel,
  member_required_switch_error: optionalLabel,
  member_required_loading: optionalLabel,
} satisfies Record<keyof MemberRequiredLabels, typeof optionalLabel>).annotate({
  identifier: "MemberRequiredMessages",
});
export type MemberRequiredMessages = typeof MemberRequiredMessagesSchema.Type;

export const interpolate = (value: string, params: Record<string, string>) =>
  Object.entries(params).reduce(
    (current, [key, replacement]) =>
      current.replace(`{${key}}`, () => replacement),
    value,
  );

export const resolveMemberRequiredMessages = (
  locale: string | undefined,
  overrides: MemberRequiredMessages | undefined,
) => {
  const copy: MemberRequiredLabels = {
    ...(locale?.toLowerCase().split("-")[0] === "fr"
      ? defaultMessages.fr
      : defaultMessages.en),
  };
  if (overrides) {
    for (const key of Object.keys(copy) as (keyof MemberRequiredLabels)[]) {
      copy[key] = overrides[key] ?? copy[key];
    }
  }
  return copy;
};
