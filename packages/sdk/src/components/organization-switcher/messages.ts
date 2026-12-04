type Locale = "en" | "fr";

export const defaultMessages = {
  en: {
    organization_close: "Close",
    organization_delete_title: "Delete organization",
    organization_delete_description: "Permanently delete {name}?",
    organization_delete_confirm: "Delete organization",
    organization_delete_error: "Could not delete the organization.",
    organization_save: "Save",
    organization_slug_required: "Enter a slug.",
    organization_back: "Back",
    organization_contact: "Contact methods",
    organization_contact_add_email: "Add email",
    organization_contact_add_phone: "Add phone",
    organization_contact_add_social: "Add social profile",
    organization_contact_add_website: "Add website",
    organization_contact_email_type: "Email",
    organization_contact_extension: "Extension",
    organization_contact_label: "Label",
    organization_contact_invalid:
      "Check the contact information and try again.",
    organization_contact_phone_type: "Phone",
    organization_contact_platform: "Platform",
    organization_contact_remove: "Remove contact method",
    organization_contact_social_type: "Social",
    organization_contact_url: "URL",
    organization_contact_website_type: "Website",
    organization_create_description:
      "Create a workspace for team-based access.",
    organization_create_error: "Could not create the organization.",
    organization_copy_id: "Copy organization ID",
    organization_create_slug_conflict:
      "That organization slug is already in use. Choose a different slug.",
    organization_create_title: "Create organization",
    organization_edit_description:
      "Update the active organization's localized profile.",
    organization_projects_summary: "Used by {count} projects.",
    organization_projects_view: "View",
    organization_invitation_cancel: "Cancel invitation",
    organization_invitation_cancel_error: "Could not cancel the invitation.",
    organization_invitation_accept: "Accept invitation",
    organization_invitation_accept_error: "Could not accept the invitation.",
    organization_invitation_accepted: "Invitation accepted.",
    organization_invitation_expires: "Expires",
    organization_invitation_organization: "Organization",
    organization_invitation_reject: "Decline invitation",
    organization_invitation_reject_error: "Could not decline the invitation.",
    organization_invitation_rejected: "Invitation declined.",
    organization_invitation_status: "Status",
    organization_invitation_status_accepted: "Accepted",
    organization_invitation_status_canceled: "Canceled",
    organization_invitation_status_expired: "Expired",
    organization_invitation_status_pending: "Pending",
    organization_invitation_status_rejected: "Rejected",
    organization_invitations_description:
      "Track pending and expired invitations.",
    organization_invitations_empty: "No invitations.",
    organization_invitations_heading: "Invitations",
    organization_invitations_load_error:
      "Could not load organization invitations.",
    organization_user_invitations_description:
      "Review invitations sent to your email address and choose which organizations to join.",
    organization_user_invitations_empty: "You have no pending invitations.",
    organization_user_invitations_title: "Organization invitations",
    organization_invite_error: "Could not send the invitation.",
    organization_invite_member_description:
      "Send an invitation to join this organization with the selected role.",
    organization_invite_member_title: "Invite a member",
    organization_loading: "Loading...",
    organization_address: "Address",
    organization_address_add: "Add address",
    organization_address_country: "Country",
    organization_address_locality: "City or locality",
    organization_address_postal_code: "Postal code",
    organization_address_region: "State, province, or region",
    organization_address_street: "Street address",
    organization_parent: "Parent organization",
    organization_parent_description:
      "Optionally group this organization under another organization.",
    organization_parent_none: "No parent organization",
    organization_profile: "Profile",
    organization_icon: "Icon",
    organization_logo: "Logo",
    organization_logo_upload_error: "Could not upload the organization logo.",
    organization_member_email: "Email",
    organization_member_joined: "Joined",
    organization_member_leave: "Leave organization",
    organization_member_leave_error: "Could not leave the organization.",
    organization_member_remove: "Remove member",
    organization_member_remove_error: "Could not remove the member.",
    organization_member_role: "Role",
    organization_member_role_edit: "Edit roles",
    organization_member_role_description:
      "Select at least one role for {name}.",
    organization_member_role_save: "Save roles",
    organization_member_role_error: "Could not update the member role.",
    organization_member_user: "User",
    organization_members_description:
      "Review active members, update roles, and remove access when needed.",
    organization_members_dialog_description:
      "Manage members and invitations for {name}.",
    organization_members_empty: "No members found.",
    organization_members_heading: "Organization members",
    organization_members_load_error: "Could not load organization members.",
    organization_members_title: "Members",
    organization_name_required: "Enter a name in at least one language.",
    organization_role_admin: "Admin",
    organization_role_member: "Member",
    organization_role_owner: "Owner",
    organization_role_support: "Support",
    organization_slug: "Slug",
    organization_slug_identifier_description:
      "A unique, URL-friendly identifier for your organization.",
    organization_slug_description: "Leave blank to generate one from the name.",
    organization_switcher_empty: "You do not belong to any organizations yet.",
    organization_switcher_label: "Organization",
    organization_switcher_manage: "Manage organization",
    organization_switcher_no_other_organizations: "No other organizations.",
    organization_switcher_personal: "Personal",
    organization_translation_description:
      "Customize your organization’s name, logo, and icon for each language.",
    organization_translation_name: "Name",
    organization_update_error: "Could not update the organization.",
    table_empty: "No results.",
    user_api_key_back: "Back",
    user_api_key_create_description:
      "Configure a new API key for this organization.",
    user_api_key_create_error: "Could not create the API key.",
    user_api_key_create_title: "Create API key",
    user_api_key_copied: "Copied",
    user_api_key_copy: "Copy",
    user_api_key_created_description:
      "Copy this key now. You will not be able to see it again.",
    user_api_key_created_title: "API key created",
    user_api_key_delete_error: "Could not delete the API key.",
    user_api_key_disabled: "Disabled",
    user_api_key_edit_description:
      "Update the key name, status, allowed referrers, and permissions.",
    user_api_key_edit_title: "Edit API key",
    user_api_key_enabled: "Enabled",
    user_api_key_hidden: "Secret hidden",
    user_api_key_name: "Key name",
    user_api_key_no_permissions: "No permissions",
    user_api_key_permissions_clear_all: "Clear all",
    user_api_key_permissions: "Permissions",
    user_api_key_permissions_description:
      "Choose the project permissions this API key should receive.",
    user_api_key_permissions_select_all: "Select all",
    user_api_key_rate_limit: "Rate limit",
    user_api_key_referrers: "Allowed referrers (optional)",
    user_api_key_referrers_any: "Any referrer",
    user_api_key_referrers_column: "Referrers",
    user_api_key_referrers_description:
      "Enter any number of URLs, separated by commas or new lines. Leave empty to allow any referrer.",
    user_api_key_referrers_error: "{referrer} is not a valid HTTP(S) URL.",
    user_api_key_referrers_placeholder:
      "https://app.example.com\nhttps://admin.example.com",
    user_api_key_starts_with: "Starts with {start}",
    user_api_key_status: "Status",
    user_api_key_unlimited: "Unlimited",
    user_api_key_update_error: "Could not update the API key.",
    user_api_key_usage: "API key usage",
    user_api_key_window_days: "{count}d",
    user_api_key_window_hours: "{count}h",
    user_api_key_window_minutes: "{count}m",
    user_api_key_window_none: "None",
    user_api_key_window_seconds: "{count}s",
    user_api_keys_load_error: "Could not load API keys.",
    user_api_keys_organization_description:
      "Create and manage API keys for {name}.",
    user_api_keys_title: "API keys",
    user_button_api_keys: "API keys",
    user_delete: "Delete",
    user_loading: "Loading...",
  },
  fr: {
    organization_close: "Fermer",
    organization_delete_title: "Supprimer l’organisation",
    organization_delete_description: "Supprimer définitivement {name}?",
    organization_delete_confirm: "Supprimer l’organisation",
    organization_delete_error: "Impossible de supprimer l’organisation.",
    organization_save: "Enregistrer",
    organization_slug_required: "Saisissez un slug.",
    organization_back: "Retour",
    organization_contact: "Moyens de contact",
    organization_contact_add_email: "Ajouter un courriel",
    organization_contact_add_phone: "Ajouter un téléphone",
    organization_contact_add_social: "Ajouter un profil social",
    organization_contact_add_website: "Ajouter un site Web",
    organization_contact_email_type: "Courriel",
    organization_contact_extension: "Poste",
    organization_contact_label: "Libellé",
    organization_contact_invalid: "Vérifiez les coordonnées et réessayez.",
    organization_contact_phone_type: "Téléphone",
    organization_contact_platform: "Plateforme",
    organization_contact_remove: "Supprimer le moyen de contact",
    organization_contact_social_type: "Réseau social",
    organization_contact_url: "URL",
    organization_contact_website_type: "Site Web",
    organization_create_description:
      "Créez un espace de travail pour l'accès en équipe.",
    organization_create_error: "Impossible de créer l'organisation.",
    organization_copy_id: "Copier l'ID de l'organisation",
    organization_create_slug_conflict:
      "Ce slug d'organisation est déjà utilisé. Choisissez un autre slug.",
    organization_create_title: "Créer une organisation",
    organization_edit_description:
      "Mettez à jour le profil localisé de l'organisation active.",
    organization_projects_summary: "Utilisée dans {count} projets.",
    organization_projects_view: "Voir",
    organization_invitation_cancel: "Annuler l'invitation",
    organization_invitation_cancel_error: "Impossible d'annuler l'invitation.",
    organization_invitation_accept: "Accepter l'invitation",
    organization_invitation_accept_error: "Impossible d'accepter l'invitation.",
    organization_invitation_accepted: "Invitation acceptée.",
    organization_invitation_expires: "Expire le",
    organization_invitation_organization: "Organisation",
    organization_invitation_reject: "Refuser l'invitation",
    organization_invitation_reject_error: "Impossible de refuser l'invitation.",
    organization_invitation_rejected: "Invitation refusée.",
    organization_invitation_status: "Statut",
    organization_invitation_status_accepted: "Acceptée",
    organization_invitation_status_canceled: "Annulée",
    organization_invitation_status_expired: "Expirée",
    organization_invitation_status_pending: "En attente",
    organization_invitation_status_rejected: "Refusée",
    organization_invitations_description:
      "Suivez les invitations en attente et expirées.",
    organization_invitations_empty: "Aucune invitation.",
    organization_invitations_heading: "Invitations",
    organization_invitations_load_error:
      "Impossible de charger les invitations de l'organisation.",
    organization_user_invitations_description:
      "Consultez les invitations envoyées à votre adresse courriel et choisissez les organisations à rejoindre.",
    organization_user_invitations_empty:
      "Vous n'avez aucune invitation en attente.",
    organization_user_invitations_title: "Invitations d'organisation",
    organization_invite_error: "Impossible d'envoyer l'invitation.",
    organization_invite_member_description:
      "Envoyez une invitation à rejoindre cette organisation avec le rôle sélectionné.",
    organization_invite_member_title: "Inviter un membre",
    organization_loading: "Chargement...",
    organization_address: "Adresse",
    organization_address_add: "Ajouter une adresse",
    organization_address_country: "Pays",
    organization_address_locality: "Ville ou localité",
    organization_address_postal_code: "Code postal",
    organization_address_region: "État, province ou région",
    organization_address_street: "Adresse municipale",
    organization_parent: "Organisation parente",
    organization_parent_description:
      "Regroupez facultativement cette organisation sous une autre organisation.",
    organization_parent_none: "Aucune organisation parente",
    organization_profile: "Profil",
    organization_icon: "Icône",
    organization_logo: "Logo",
    organization_logo_upload_error:
      "Impossible de téléverser le logo de l'organisation.",
    organization_member_email: "Courriel",
    organization_member_joined: "Arrivée",
    organization_member_leave: "Quitter l'organisation",
    organization_member_leave_error: "Impossible de quitter l'organisation.",
    organization_member_remove: "Retirer le membre",
    organization_member_remove_error: "Impossible de retirer le membre.",
    organization_member_role: "Rôle",
    organization_member_role_edit: "Modifier les rôles",
    organization_member_role_description:
      "Sélectionnez au moins un rôle pour {name}.",
    organization_member_role_save: "Enregistrer les rôles",
    organization_member_role_error: "Impossible de modifier le rôle du membre.",
    organization_member_user: "Utilisateur",
    organization_members_description:
      "Consultez les membres actifs, modifiez les rôles et retirez les accès au besoin.",
    organization_members_dialog_description:
      "Gérez les membres et les invitations de {name}.",
    organization_members_empty: "Aucun membre trouvé.",
    organization_members_heading: "Membres de l'organisation",
    organization_members_load_error:
      "Impossible de charger les membres de l'organisation.",
    organization_members_title: "Membres",
    organization_name_required: "Saisissez un nom dans au moins une langue.",
    organization_role_admin: "Admin",
    organization_role_member: "Membre",
    organization_role_owner: "Propriétaire",
    organization_role_support: "Support",
    organization_slug: "Slug",
    organization_slug_identifier_description:
      "Un identifiant unique pour votre organisation, adapté aux URL.",
    organization_slug_description:
      "Laissez vide pour en générer un à partir du nom.",
    organization_switcher_empty:
      "Vous n'appartenez encore à aucune organisation.",
    organization_switcher_label: "Organisation",
    organization_switcher_manage: "Gérer l'organisation",
    organization_switcher_no_other_organizations: "Aucune autre organisation.",
    organization_switcher_personal: "Personnel",
    organization_translation_description:
      "Personnalisez le nom, le logo et l’icône de votre organisation pour chaque langue.",
    organization_translation_name: "Nom",
    organization_update_error: "Impossible de mettre à jour l'organisation.",
    table_empty: "Aucun résultat.",
    user_api_key_back: "Retour",
    user_api_key_create_description:
      "Configurez une nouvelle clé API pour cette organisation.",
    user_api_key_create_error: "Impossible de créer la clé API.",
    user_api_key_create_title: "Créer une clé API",
    user_api_key_copied: "Copié",
    user_api_key_copy: "Copier",
    user_api_key_created_description:
      "Copiez cette clé maintenant. Vous ne pourrez plus la voir.",
    user_api_key_created_title: "Clé API créée",
    user_api_key_delete_error: "Impossible de supprimer la clé API.",
    user_api_key_disabled: "Désactivée",
    user_api_key_edit_description:
      "Mettez à jour le nom, le statut, les référents autorisés et les autorisations de la clé.",
    user_api_key_edit_title: "Modifier la clé API",
    user_api_key_enabled: "Activée",
    user_api_key_hidden: "Secret masqué",
    user_api_key_name: "Nom de la clé",
    user_api_key_no_permissions: "Aucune autorisation",
    user_api_key_permissions_clear_all: "Tout effacer",
    user_api_key_permissions: "Autorisations",
    user_api_key_permissions_description:
      "Choisissez les autorisations de projet à attribuer à cette clé API.",
    user_api_key_permissions_select_all: "Tout sélectionner",
    user_api_key_rate_limit: "Limite de débit",
    user_api_key_referrers: "Référents autorisés (facultatifs)",
    user_api_key_referrers_any: "Tout référent",
    user_api_key_referrers_column: "Référents",
    user_api_key_referrers_description:
      "Saisissez autant d'URL que nécessaire, séparées par des virgules ou des sauts de ligne. Laissez vide pour autoriser tout référent.",
    user_api_key_referrers_error:
      "{referrer} n'est pas une URL HTTP(S) valide.",
    user_api_key_referrers_placeholder:
      "https://app.example.com\nhttps://admin.example.com",
    user_api_key_starts_with: "Commence par {start}",
    user_api_key_status: "Statut",
    user_api_key_unlimited: "Illimitée",
    user_api_key_update_error: "Impossible de mettre à jour la clé API.",
    user_api_key_usage: "Utilisation de la clé API",
    user_api_key_window_days: "{count} j",
    user_api_key_window_hours: "{count} h",
    user_api_key_window_minutes: "{count} min",
    user_api_key_window_none: "Aucune",
    user_api_key_window_seconds: "{count} s",
    user_api_keys_load_error: "Impossible de charger les clés API.",
    user_api_keys_organization_description:
      "Créez et gérez les clés API de {name}.",
    user_api_keys_title: "Clés API",
    user_button_api_keys: "Clés API",
    user_delete: "Supprimer",
    user_loading: "Chargement...",
  },
} as const satisfies Record<Locale, Record<string, string>>;

type OrganizationSwitcherMessageKey = keyof (typeof defaultMessages)["en"];

export type OrganizationSwitcherMessages = Partial<
  Record<OrganizationSwitcherMessageKey, string>
>;

export const getLocale = (): Locale =>
  (
    globalThis.document?.documentElement.lang ||
    globalThis.navigator?.language ||
    "en"
  )
    .toLowerCase()
    .startsWith("fr")
    ? "fr"
    : "en";

export const organizationSwitcherMessages = (
  overrides?: OrganizationSwitcherMessages,
  locale = getLocale(),
) => ({
  ...(locale.toLowerCase().split("-")[0] === "fr"
    ? defaultMessages.fr
    : defaultMessages.en),
  ...overrides,
});

type OrganizationSwitcherLabels = ReturnType<
  typeof organizationSwitcherMessages
>;
type OrganizationMessageFunction = (
  params?: Record<string, string | number>,
) => string;

const interpolate = (
  value: string,
  params?: Record<string, string | number>,
) =>
  params
    ? value.replace(/\{([^}]+)\}/g, (_, key: string) =>
        String(params[key] ?? `{${key}}`),
      )
    : value;

const interpolateMessage = (
  labels: OrganizationSwitcherLabels,
  key: string,
  params?: Record<string, string | number>,
) => {
  const entry = Object.entries(labels).find(([labelKey]) => labelKey === key);
  return interpolate(entry?.[1] ?? key, params);
};

export const organizationMessageFns = (labels: OrganizationSwitcherLabels) => {
  return new Proxy<Record<string, OrganizationMessageFunction>>(
    {},
    {
      get:
        (_target, key: string) => (params?: Record<string, string | number>) =>
          interpolateMessage(labels, key, params),
    },
  );
};
