import { useNavigate } from "@tanstack/react-router";
import { Option, Schema } from "effect";
import { getOAuthAuthorizationQuery } from "../oauth/authorization.js";
import { AsyncResult } from "effect/reactivity";
import { HttpClientError } from "effect/http";
import { useEffect, useRef } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ErrorMessage } from "@krak-stack/registry/effect-form";
import {
  type KrakstackAuthLocale,
  useKrakstackAuth,
} from "./auth-provider/react.js";
import {
  AuthBadRequest,
  AuthInternalServerError,
  AuthTooManyRequests,
  AuthUnauthorized,
  AuthRedirectURLFromString,
} from "./../auth/schema.js";
import type {
  AuthConflict,
  AuthExpectationFailed,
  AuthForbidden,
  AuthNotFound,
} from "./../auth/schema.js";

const defaultMessages = {
  en: {
    auth_continue_with_google: "Continue with Google",
    auth_single_sign_on: "Single sign-on",
    auth_last_used: "Last used",
    auth_sso_error:
      "Could not sign in with company SSO. Check your work email or try another sign-in method.",
    auth_sign_in: "Sign in",
    field_email: "Email",
    field_password: "Password",
    forgot_password_back_to_sign_in: "Back to sign in",
    forgot_password_change_email: "Change email",
    forgot_password_description:
      "Enter your email and we will send a reset link if an account exists.",
    forgot_password_error: "Unable to send password reset email.",
    forgot_password_submit: "Send reset link",
    forgot_password_success:
      "If an account exists for that email, a reset link has been sent.",
    forgot_password_title: "Reset password",
    user_password_reset_title: "Check your email",
    user_password_reset_sending: "Sending reset email…",
    user_password_reset_resend: "Resend email",
    user_password_reset_countdown: "Resend in {seconds}s",
    forgot_password_success_email:
      "If an account exists for {email}, we’ve sent a password-reset link.",
    error_network:
      "We couldn't reach the server. Check your connection and try again.",
    error_rate_limited:
      "Too many attempts. Please wait a moment before trying again.",
    error_service_unavailable:
      "The authentication service is temporarily unavailable. Please try again.",
    oauth_client_no_auth_methods:
      "No authentication methods are enabled for this application.",
    reset_password_description: "Enter a new password for your account.",
    reset_password_error: "Unable to reset password.",
    reset_password_missing_token: "The password reset link is missing a token.",
    reset_password_new_password: "New password",
    reset_password_title: "Choose a new password",
    sign_in_change_email: "Back",
    sign_in_continue: "Continue",
    sign_in_description: "Enter your email to continue.",
    switch_account: "Switch account",
    switch_account_description:
      "You’re signed in as {email}. Switch accounts to sign in with the email from this link.",
    switch_account_continue: "Continue with current account",
    switch_account_error: "Couldn’t sign out. Please try again.",
    sign_in_email_as: "Signing in as {email}",
    sign_in_email_otp_code: "Email code",
    sign_in_email_otp_error: "Unable to verify the sign-in code.",
    sign_in_otp_expiry: "Your code expires 5 minutes after it's sent.",
    sign_in_email_otp_resend: "Resend code",
    sign_in_email_otp_resend_countdown: "Resend in {seconds}s",
    sign_in_email_otp_send_error: "Unable to send the sign-in code.",
    sign_in_email_otp_verify: "Verify code",
    sign_in_error: "Unable to sign in.",
    sign_in_invalid_credentials: "The email or password is incorrect.",
    auth_invalid_code: "The code is invalid or has expired.",
    sign_in_forgot_password: "Forgot your password?",
    sign_in_method_email_code: "Email code",
    sign_in_method_password: "Password",
    two_factor_backup_code: "Backup code",
    two_factor_code: "Authentication code",
    two_factor_email_code: "Email verification code",
    two_factor_email_code_sent: "A verification code was sent to your email.",
    two_factor_send_email_code: "Send email code",
    two_factor_send_email_code_error:
      "Could not send an email verification code.",
    two_factor_title: "Two-factor verification",
    two_factor_trust_device: "Trust this device for 30 days",
    two_factor_use_backup_code: "Use a backup code",
    two_factor_use_totp: "Use authenticator code",
    two_factor_verify_backup_description:
      "Enter one of your backup codes to continue.",
    two_factor_verify_description:
      "Enter the code from your authenticator app to continue.",
    two_factor_verify_email_description:
      "Enter the verification code sent to your email to continue.",
    two_factor_verify_error: "Could not verify the code.",
  },
  fr: {
    auth_continue_with_google: "Continuer avec Google",
    auth_single_sign_on: "Authentification unique",
    auth_last_used: "Dernière méthode utilisée",
    auth_sso_error:
      "Impossible de vous connecter avec le SSO de l’entreprise. Vérifiez votre adresse courriel professionnelle ou essayez une autre méthode de connexion.",
    auth_sign_in: "Se connecter",
    field_email: "Courriel",
    field_password: "Mot de passe",
    forgot_password_back_to_sign_in: "Retour à la connexion",
    forgot_password_change_email: "Modifier le courriel",
    forgot_password_description:
      "Saisissez votre courriel et nous enverrons un lien de réinitialisation si un compte existe.",
    forgot_password_error:
      "Impossible d'envoyer le courriel de réinitialisation.",
    forgot_password_submit: "Envoyer le lien",
    forgot_password_success:
      "Si un compte existe pour ce courriel, un lien de réinitialisation a été envoyé.",
    forgot_password_title: "Réinitialiser le mot de passe",
    user_password_reset_title: "Consultez votre courriel",
    user_password_reset_sending: "Envoi du courriel de réinitialisation…",
    user_password_reset_resend: "Renvoyer le courriel",
    user_password_reset_countdown: "Renvoyer dans {seconds} s",
    forgot_password_success_email:
      "Si un compte existe pour {email}, nous avons envoyé un lien de réinitialisation.",
    error_network:
      "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    error_rate_limited:
      "Trop de tentatives. Veuillez patienter un moment avant de réessayer.",
    error_service_unavailable:
      "Le service d'authentification est temporairement indisponible. Veuillez réessayer.",
    oauth_client_no_auth_methods:
      "Aucune méthode d'authentification n'est activée pour cette application.",
    reset_password_description:
      "Saisissez un nouveau mot de passe pour votre compte.",
    reset_password_error: "Impossible de réinitialiser le mot de passe.",
    reset_password_missing_token:
      "Le lien de réinitialisation du mot de passe ne contient pas de jeton.",
    reset_password_new_password: "Nouveau mot de passe",
    reset_password_title: "Choisir un nouveau mot de passe",
    sign_in_change_email: "Retour",
    sign_in_continue: "Continuer",
    sign_in_description: "Saisissez votre courriel pour continuer.",
    switch_account: "Changer de compte",
    switch_account_description:
      "Vous êtes connecté avec l’adresse {email}. Changez de compte pour vous connecter avec l’adresse indiquée dans ce lien.",
    switch_account_continue: "Continuer avec le compte actuel",
    switch_account_error: "Impossible de vous déconnecter. Veuillez réessayer.",
    sign_in_email_as: "Connexion avec {email}",
    sign_in_email_otp_code: "Code courriel",
    sign_in_email_otp_error: "Impossible de vérifier le code de connexion.",
    sign_in_otp_expiry: "Votre code expire 5 minutes après son envoi.",
    sign_in_email_otp_resend: "Renvoyer le code",
    sign_in_email_otp_resend_countdown: "Renvoyer dans {seconds} s",
    sign_in_email_otp_send_error: "Impossible d'envoyer le code de connexion.",
    sign_in_email_otp_verify: "Vérifier le code",
    sign_in_error: "Impossible de se connecter.",
    sign_in_invalid_credentials:
      "Le courriel ou le mot de passe est incorrect.",
    auth_invalid_code: "Le code est invalide ou a expiré.",
    sign_in_forgot_password: "Mot de passe oublié?",
    sign_in_method_email_code: "Code par courriel",
    sign_in_method_password: "Mot de passe",
    two_factor_backup_code: "Code de secours",
    two_factor_code: "Code d'authentification",
    two_factor_email_code: "Code de vérification par courriel",
    two_factor_email_code_sent:
      "Un code de vérification a été envoyé à votre courriel.",
    two_factor_send_email_code: "Envoyer un code par courriel",
    two_factor_send_email_code_error:
      "Impossible d'envoyer un code de vérification par courriel.",
    two_factor_title: "Vérification à deux facteurs",
    two_factor_trust_device: "Faire confiance à cet appareil pendant 30 jours",
    two_factor_use_backup_code: "Utiliser un code de secours",
    two_factor_use_totp: "Utiliser le code d'authentification",
    two_factor_verify_backup_description:
      "Saisissez l'un de vos codes de secours pour continuer.",
    two_factor_verify_description:
      "Saisissez le code de votre application d'authentification pour continuer.",
    two_factor_verify_email_description:
      "Saisissez le code de vérification envoyé à votre courriel pour continuer.",
    two_factor_verify_error: "Impossible de vérifier le code.",
  },
} as const;

export const labels = (locale: KrakstackAuthLocale) => ({
  ...defaultMessages[locale],
});

type AuthErrorMessages = {
  fallback: string;
  badRequest?: string | undefined;
  unauthorized?: string | undefined;
};

type AuthClientError =
  | AuthBadRequest
  | AuthUnauthorized
  | AuthForbidden
  | AuthNotFound
  | AuthConflict
  | AuthExpectationFailed
  | AuthTooManyRequests
  | AuthInternalServerError
  | HttpClientError.HttpClientError
  | Schema.SchemaError;

export const AuthSubmitError = <A,>({
  result,
  labels: m,
  messages,
}: {
  result: AsyncResult.AsyncResult<A, AuthClientError>;
  labels: ReturnType<typeof labels>;
  messages: AuthErrorMessages;
}) => {
  const error = Option.getOrUndefined(AsyncResult.error(result));
  if (!error) return null;

  let message = messages.fallback;
  if (error instanceof AuthBadRequest) {
    message = messages.badRequest ?? messages.fallback;
  } else if (error instanceof AuthUnauthorized) {
    message = messages.unauthorized ?? messages.fallback;
  } else if (error instanceof AuthTooManyRequests) {
    message = m.error_rate_limited;
  } else if (error instanceof AuthInternalServerError) {
    message = m.error_service_unavailable;
  } else if (HttpClientError.isHttpClientError(error)) {
    message =
      error.reason._tag === "TransportError"
        ? m.error_network
        : error.reason._tag === "StatusCodeError" &&
            error.reason.response.status === 429
          ? m.error_rate_limited
          : m.error_service_unavailable;
  } else if (Schema.isSchemaError(error)) {
    return null;
  }

  return <ErrorMessage text={message} />;
};

export type AuthFormProps = {
  baseUrl?: string | undefined;
  locale?: KrakstackAuthLocale | undefined;
  defaultRedirectTo?: string | undefined;
};

export const useAuthFormOptions = ({ baseUrl, locale }: AuthFormProps) => {
  const auth = useKrakstackAuth();
  const resolvedLocale = locale ?? auth?.locale ?? "en";
  const localeRef = useRef(resolvedLocale);
  useEffect(() => {
    localeRef.current = resolvedLocale;
  }, [resolvedLocale]);

  return {
    baseUrl: baseUrl ?? auth?.baseUrl,
    currentLocale: resolvedLocale,
    // Form atoms retain their initial handlers; resolve the locale when sending.
    locale: () => localeRef.current,
    labels: labels(resolvedLocale),
    projectConfig: auth?.projectConfig,
  };
};

export const text = (value: string, params?: Record<string, string>) =>
  Object.entries(params ?? {}).reduce(
    (current, [key, replacement]) => current.replace(`{${key}}`, replacement),
    value,
  );

export const authLinkClassName = cn(
  buttonVariants({ variant: "link", size: null }),
  "h-auto align-baseline",
);

const getOAuthAuthorizeTarget = (searchString: string) => {
  const query = getOAuthAuthorizationQuery(searchString);
  return query ? `/api/auth/oauth2/authorize?${query}` : null;
};

export const getRedirectTarget = (
  searchString: string,
  defaultRedirectTo = "/",
) => {
  const oauthTarget = getOAuthAuthorizeTarget(searchString);
  if (oauthTarget) return oauthTarget;

  const decode = Schema.decodeUnknownOption(AuthRedirectURLFromString());
  const target = getAuthRedirectParam(searchString);
  if (target && Option.isSome(decode(target))) return target;
  return Option.isSome(decode(defaultRedirectTo)) ? defaultRedirectTo : "/";
};

const getAuthRedirectParam = (searchString: string) => {
  const search = new URLSearchParams(searchString);
  return (
    search.get("callbackURL") ??
    search.get("redirect") ??
    search.get("redirectTo") ??
    search.get("returnTo")
  );
};

export const getSearchParam = (searchString: string, key: string) =>
  new URLSearchParams(searchString).get(key);

export const navigateTarget = (
  target: string,
  navigate: ReturnType<typeof useNavigate>,
) => {
  // Return destinations are complete URLs, including any search and hash.
  // API callbacks must reach the server rather than the client route tree.
  if (target.startsWith("/api/") || URL.canParse(target)) {
    globalThis.window.location.href = target;
    return;
  }

  const url = new URL(target, "http://localhost");
  return navigate({
    to: url.pathname,
    search: Object.fromEntries(url.searchParams),
    hash: url.hash.slice(1),
  });
};
