export const defaultMessages = {
  en: {
    user_delete_title: "Delete account",
    user_delete_description:
      "Permanently delete your account and unshared personal organizations. This cannot be undone.",
    user_delete_projects: "Connected projects",
    user_delete_organizations: "Organizations to resolve",
    user_delete_retention:
      "Project cleanup is requested separately. Legal retention may apply.",
    user_delete_missing: "Some projects need support to complete cleanup.",
    user_delete_owner:
      "Transfer ownership or delete these in the organization switcher. Shared personal organizations need support.",
    user_delete_admin: "Remove your platform admin role before continuing.",
    user_delete_confirm: "Type DELETE to confirm",
    user_delete_password: "Current password (if required)",
    user_delete_error:
      "Unable to delete your account. Check your password, or sign in again and retry.",
    user_delete_load_error:
      "Loading requirements… Close and retry if this takes too long.",
    user_delete_complete:
      "Your account is deleted. Project cleanup may still be pending; retained records are not necessarily erased.",
    user_delete_done: "Done",
    table_empty: "No results.",
    user_account_cancel: "Cancel",
    user_account_back: "Back",
    user_two_factor_manage: "Manage",
    user_account_change: "Change",
    user_account_confirm_revoke: "Revoke account",
    user_account_connected: "Connected",
    user_account_current_password: "Current password",
    sign_in_forgot_password: "Forgot your password?",
    user_password_reset_title: "Check your email",
    user_password_reset_description:
      "We sent you a link to reset your password. After resetting, sign in again to continue.",
    user_password_reset_error:
      "Unable to send password reset email. Please try again.",
    user_password_reset_sending: "Sending reset email…",
    user_password_reset_resend: "Resend email",
    user_password_reset_countdown: "Resend in {seconds}s",
    user_account_google_connect: "Set up",
    user_account_google_description:
      "Use your Google account as a sign-in option.",
    user_account_google_link_error: "Could not connect Google.",
    user_account_google_title: "Google",
    user_account_new_password: "New password",
    user_account_not_connected: "Not connected",
    user_account_only_method: "Only sign-in method",
    user_account_password_change_description:
      "Update the password used to sign in with your email.",
    user_account_password_change_error: "Could not change your password.",
    user_account_password_change_submit: "Change password",
    user_account_password_change_success: "Your password has been updated.",
    user_account_password_change_title: "Change password",
    user_account_password_connected_description:
      "Password sign-in is enabled for this account.",
    user_account_password_description:
      "Use an email and password as a sign-in option.",
    user_account_password_set: "Set password",
    user_account_password_setup: "Set up",
    user_account_password_set_error: "Could not set your password.",
    user_account_password_title: "Password",
    user_account_password_verify_error: "Could not verify your password.",
    user_account_revoke: "Revoke",
    user_account_revoke_description:
      "Revoke {provider} from this account. You will not be able to use it to sign in unless you connect it again.",
    user_account_revoke_error: "Could not revoke this account.",
    user_accounts_description: "Manage your password and connected accounts.",
    user_accounts_load_error: "Could not load connected accounts.",
    user_accounts_title: "Sign-in methods",
    user_account_email_otp_title: "Email OTP",
    user_account_email_otp_status: "Always available",
    user_account_email_otp_description:
      "Sign in with a one-time code sent to your email.",
    user_api_key_copied: "Copied",
    user_api_key_copy: "Copy",
    user_api_key_back: "Back",
    user_api_key_create_description:
      "Configure a new API key for your user account.",
    user_api_key_create_error: "Could not create the API key.",
    user_api_key_create_title: "Create API key",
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
      "Choose the permissions this API key should receive.",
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
    user_api_key_status: "Status",
    user_api_key_unlimited: "Unlimited",
    user_api_key_update_error: "Could not update the API key.",
    user_api_key_usage: "API key usage",
    user_api_key_window_days: "{count}d",
    user_api_key_window_hours: "{count}h",
    user_api_key_window_minutes: "{count}m",
    user_api_key_window_none: "None",
    user_api_key_window_seconds: "{count}s",
    user_api_keys_description:
      "Create and manage API keys for your user account.",
    user_api_keys_export_file_name: "api-keys.csv",
    user_api_keys_load_error: "Could not load API keys.",
    user_api_keys_title: "API keys",
    user_button_account: "Account",
    user_button_admin_organizations: "Organizations",
    user_button_admin_organizations_description:
      "Review and manage organizations.",
    user_button_admin_users: "Users",
    user_button_admin_users_description: "Review and manage users.",
    user_button_api_keys: "API keys",
    user_button_aria_label: "Open user menu",
    user_button_impersonating: "Impersonating",
    user_button_logout: "Log out",
    user_button_logout_error: "Could not log out. Try again.",
    user_button_security: "Security",
    user_button_stop_impersonating: "Stop impersonating",
    user_button_stop_impersonating_error:
      "Could not stop impersonating. Try again.",
    user_delete: "Delete",
    user_field_password: "Password",
    user_form_description:
      "Update the profile details associated with your account.",
    user_form_projects_summary: "Used by {count} projects.",
    user_form_projects_view: "View",
    user_form_name_label: "Name",
    user_form_name_required: "Enter a name.",
    user_form_submit: "Submit",
    user_form_title: "Account",
    user_form_update_error: "Unable to update your account.",
    user_loading: "Loading...",
    user_contact_add_email: "Add email",
    user_contact_add_phone: "Add phone",
    user_contact_add_social: "Add social profile",
    user_contact_add_website: "Add website",
    user_contact_description:
      "Add up to 8 public contacts of each type, separately from the email used to sign in.",
    user_contact_email_type: "Email",
    user_contact_primary: "Primary",
    user_contact_extension: "Extension",
    user_contact_label: "Label",
    user_contact_phone_type: "Phone",
    user_contact_platform: "Platform",
    user_contact_remove: "Remove contact method",
    user_contact_social_type: "Social",
    user_contact_title: "Contact methods",
    user_contact_url: "URL",
    user_contact_validation_error:
      "Review your contact methods and keep the total metadata below 2 KB.",
    user_contact_website_type: "Website",
    user_profile_description: "Update your public profile details.",
    user_profile_image_upload_error: "Could not upload your profile photo.",
    user_profile_photo_upload_label: "Profile photo",
    user_profile_title: "Profile",
    user_security_description:
      "Protect your account with authenticator app verification.",
    user_security_title: "Security",
    user_two_factor_backup_codes_warning:
      "Save these backup codes now. They are shown only during setup.",
    user_two_factor_code: "Authentication code",
    user_two_factor_description:
      "Use a time-based one-time password from your authenticator app.",
    user_two_factor_disable_error:
      "Could not disable two-factor authentication.",
    user_two_factor_disabled: "Disabled",
    user_two_factor_disabled_message: "Two-factor authentication is disabled.",
    user_two_factor_enable_error: "Could not start two-factor setup.",
    user_two_factor_enable_submit: "Enable",
    user_confirm_password: "Confirm password",
    user_two_factor_enabled: "Enabled",
    user_two_factor_enabled_message: "Two-factor authentication is enabled.",
    user_two_factor_scan_description:
      "Add this account to your authenticator app, then enter the generated code below.",
    user_two_factor_scan_title: "Scan this QR code",
    user_two_factor_title: "Two-factor authentication",
    user_two_factor_section_description:
      "Require a second verification step when you sign in.",
    user_two_factor_authenticator_app: "Authenticator app",
    user_two_factor_verify_error: "Could not verify the code.",
  },
  fr: {
    user_delete_title: "Supprimer le compte",
    user_delete_description:
      "Supprimez définitivement votre compte et vos organisations personnelles non partagées. Cette action est irréversible.",
    user_delete_projects: "Projets liés",
    user_delete_organizations: "Organisations à régler",
    user_delete_retention:
      "Le nettoyage des projets est demandé séparément. Une conservation légale peut s’appliquer.",
    user_delete_missing:
      "Certains projets nécessitent l’assistance pour terminer le nettoyage.",
    user_delete_owner:
      "Transférez la propriété ou supprimez ces organisations dans le sélecteur. Les organisations personnelles partagées nécessitent l’assistance.",
    user_delete_admin:
      "Retirez votre rôle administrateur de plateforme avant de continuer.",
    user_delete_confirm: "Saisissez DELETE pour confirmer",
    user_delete_password: "Mot de passe actuel (si nécessaire)",
    user_delete_error:
      "Impossible de supprimer le compte. Vérifiez votre mot de passe ou reconnectez-vous, puis réessayez.",
    user_delete_load_error:
      "Chargement des conditions… Fermez et réessayez si l’attente se prolonge.",
    user_delete_complete:
      "Votre compte est supprimé. Le nettoyage des projets peut être en attente ; les données conservées ne sont pas nécessairement effacées.",
    user_delete_done: "Terminé",
    table_empty: "Aucun résultat.",
    user_account_cancel: "Annuler",
    user_account_back: "Retour",
    user_two_factor_manage: "Gérer",
    user_account_change: "Modifier",
    user_account_confirm_revoke: "Révoquer le compte",
    user_account_connected: "Connecté",
    user_account_current_password: "Mot de passe actuel",
    sign_in_forgot_password: "Mot de passe oublié?",
    user_password_reset_title: "Consultez votre courriel",
    user_password_reset_description:
      "Nous vous avons envoyé un lien pour réinitialiser votre mot de passe. Après la réinitialisation, reconnectez-vous pour continuer.",
    user_password_reset_error:
      "Impossible d’envoyer le courriel de réinitialisation. Veuillez réessayer.",
    user_password_reset_sending: "Envoi du courriel de réinitialisation…",
    user_password_reset_resend: "Renvoyer le courriel",
    user_password_reset_countdown: "Renvoyer dans {seconds} s",
    user_account_google_connect: "Configurer",
    user_account_google_description:
      "Utilisez votre compte Google comme option de connexion.",
    user_account_google_link_error: "Impossible de connecter Google.",
    user_account_google_title: "Google",
    user_account_new_password: "Nouveau mot de passe",
    user_account_not_connected: "Non connecté",
    user_account_only_method: "Seule méthode de connexion",
    user_account_password_change_description:
      "Mettez à jour le mot de passe utilisé pour vous connecter avec votre courriel.",
    user_account_password_change_error:
      "Impossible de modifier votre mot de passe.",
    user_account_password_change_submit: "Modifier le mot de passe",
    user_account_password_change_success:
      "Votre mot de passe a été mis à jour.",
    user_account_password_change_title: "Modifier le mot de passe",
    user_account_password_connected_description:
      "La connexion par mot de passe est activée pour ce compte.",
    user_account_password_description:
      "Utilisez un courriel et un mot de passe comme option de connexion.",
    user_account_password_set: "Définir le mot de passe",
    user_account_password_setup: "Configurer",
    user_account_password_set_error:
      "Impossible de définir votre mot de passe.",
    user_account_password_title: "Mot de passe",
    user_account_password_verify_error:
      "Impossible de vérifier votre mot de passe.",
    user_account_revoke: "Révoquer",
    user_account_revoke_description:
      "Révoquez {provider} de ce compte. Vous ne pourrez plus l'utiliser pour vous connecter, sauf si vous le reconnectez.",
    user_account_revoke_error: "Impossible de révoquer ce compte.",
    user_accounts_description:
      "Gérez votre mot de passe et vos comptes connectés.",
    user_accounts_load_error: "Impossible de charger les comptes connectés.",
    user_accounts_title: "Méthodes de connexion",
    user_account_email_otp_title: "Code à usage unique par e-mail",
    user_account_email_otp_status: "Toujours disponible",
    user_account_email_otp_description:
      "Connectez-vous avec un code à usage unique envoyé à votre adresse e-mail.",
    user_api_key_copied: "Copié",
    user_api_key_copy: "Copier",
    user_api_key_back: "Retour",
    user_api_key_create_description:
      "Configurez une nouvelle clé API pour votre compte utilisateur.",
    user_api_key_create_error: "Impossible de créer la clé API.",
    user_api_key_create_title: "Créer une clé API",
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
      "Choisissez les autorisations que cette clé API doit recevoir.",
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
    user_api_key_status: "Statut",
    user_api_key_unlimited: "Illimitée",
    user_api_key_update_error: "Impossible de mettre à jour la clé API.",
    user_api_key_usage: "Utilisation de la clé API",
    user_api_key_window_days: "{count} j",
    user_api_key_window_hours: "{count} h",
    user_api_key_window_minutes: "{count} min",
    user_api_key_window_none: "Aucune",
    user_api_key_window_seconds: "{count} s",
    user_api_keys_description:
      "Créez et gérez des clés API pour votre compte utilisateur.",
    user_api_keys_export_file_name: "cles-api.csv",
    user_api_keys_load_error: "Impossible de charger les clés API.",
    user_api_keys_title: "Clés API",
    user_button_account: "Compte",
    user_button_admin_organizations: "Organisations",
    user_button_admin_organizations_description:
      "Consultez et gérez les organisations.",
    user_button_admin_users: "Utilisateurs",
    user_button_admin_users_description: "Consultez et gérez les utilisateurs.",
    user_button_api_keys: "Clés API",
    user_button_aria_label: "Ouvrir le menu utilisateur",
    user_button_impersonating: "Imitation",
    user_button_logout: "Se déconnecter",
    user_button_logout_error: "Impossible de se déconnecter. Réessayez.",
    user_button_security: "Sécurité",
    user_button_stop_impersonating: "Arrêter l'imitation",
    user_button_stop_impersonating_error:
      "Impossible d'arrêter l'imitation. Réessayez.",
    user_delete: "Supprimer",
    user_field_password: "Mot de passe",
    user_form_description:
      "Mettez à jour les informations de profil associées à votre compte.",
    user_form_projects_summary: "Utilisé dans {count} projets.",
    user_form_projects_view: "Voir",
    user_form_name_label: "Nom",
    user_form_name_required: "Saisissez un nom.",
    user_form_submit: "Soumettre",
    user_form_title: "Compte",
    user_form_update_error: "Impossible de mettre à jour votre compte.",
    user_loading: "Chargement...",
    user_contact_add_email: "Ajouter un courriel",
    user_contact_add_phone: "Ajouter un téléphone",
    user_contact_add_social: "Ajouter un profil social",
    user_contact_add_website: "Ajouter un site Web",
    user_contact_description:
      "Ajoutez jusqu’à 8 coordonnées publiques de chaque type, distinctes du courriel utilisé pour vous connecter.",
    user_contact_email_type: "Courriel",
    user_contact_primary: "Principal",
    user_contact_extension: "Poste",
    user_contact_label: "Libellé",
    user_contact_phone_type: "Téléphone",
    user_contact_platform: "Plateforme",
    user_contact_remove: "Supprimer le moyen de contact",
    user_contact_social_type: "Réseau social",
    user_contact_title: "Moyens de contact",
    user_contact_url: "URL",
    user_contact_validation_error:
      "Vérifiez vos moyens de contact et limitez les métadonnées totales à 2 Ko.",
    user_contact_website_type: "Site Web",
    user_profile_description:
      "Mettez à jour les informations de votre profil public.",
    user_profile_image_upload_error:
      "Impossible de téléverser votre photo de profil.",
    user_profile_photo_upload_label: "Photo de profil",
    user_profile_title: "Profil",
    user_security_description:
      "Protégez votre compte avec une vérification par application d'authentification.",
    user_security_title: "Sécurité",
    user_two_factor_backup_codes_warning:
      "Enregistrez ces codes de secours maintenant. Ils ne sont affichés que pendant la configuration.",
    user_two_factor_code: "Code d'authentification",
    user_two_factor_description:
      "Utilisez un mot de passe à usage unique généré par votre application d'authentification.",
    user_two_factor_disable_error:
      "Impossible de désactiver l'authentification à deux facteurs.",
    user_two_factor_disabled: "Désactivée",
    user_two_factor_disabled_message:
      "L'authentification à deux facteurs est désactivée.",
    user_two_factor_enable_error:
      "Impossible de démarrer la configuration à deux facteurs.",
    user_two_factor_enable_submit: "Activer",
    user_confirm_password: "Confirmer le mot de passe",
    user_two_factor_enabled: "Activée",
    user_two_factor_enabled_message:
      "L'authentification à deux facteurs est activée.",
    user_two_factor_scan_description:
      "Ajoutez ce compte à votre application d'authentification, puis saisissez le code généré ci-dessous.",
    user_two_factor_scan_title: "Scannez ce code QR",
    user_two_factor_title: "Authentification à deux facteurs",
    user_two_factor_section_description:
      "Exigez une deuxième étape de vérification à la connexion.",
    user_two_factor_authenticator_app: "Application d’authentification",
    user_two_factor_verify_error: "Impossible de vérifier le code.",
  },
} as const satisfies Record<Locale, Record<string, string>>;

type Locale = "en" | "fr";
export type UserButtonMessageKey = keyof (typeof defaultMessages)["en"];
export type UserButtonMessages = Partial<Record<UserButtonMessageKey, string>>;

export const resolveUserButtonLocale = (locale = "en"): Locale =>
  locale.toLowerCase().split("-")[0] === "fr" ? "fr" : "en";

export const userButtonMessages = (
  overrides?: UserButtonMessages,
  locale?: string,
) => ({
  ...defaultMessages[resolveUserButtonLocale(locale)],
  ...overrides,
});

type UserButtonLabels = ReturnType<typeof userButtonMessages>;
type UserButtonMessageFunction = (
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
  labels: UserButtonLabels,
  key: string,
  params?: Record<string, string | number>,
) => {
  const entry = Object.entries(labels).find(([labelKey]) => labelKey === key);
  return interpolate(entry?.[1] ?? key, params);
};

export const userButtonMessageFns = (labels: UserButtonLabels) => {
  return new Proxy<Record<string, UserButtonMessageFunction>>(
    {},
    {
      get:
        (_target, key: string) => (params?: Record<string, string | number>) =>
          interpolateMessage(labels, key, params),
    },
  );
};
