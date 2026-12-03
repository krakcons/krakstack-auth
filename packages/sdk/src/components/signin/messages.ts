export const switchAccountMessages = {
  en: {
    switch_account: "Switch account",
    switch_account_description:
      "You’re signed in as {email}. Switch accounts to sign in with the email from this link.",
    switch_account_continue: "Continue with current account",
    switch_account_error: "Couldn’t sign out. Please try again.",
  },
  fr: {
    switch_account: "Changer de compte",
    switch_account_description:
      "Vous êtes connecté avec l’adresse {email}. Changez de compte pour vous connecter avec l’adresse indiquée dans ce lien.",
    switch_account_continue: "Continuer avec le compte actuel",
    switch_account_error: "Impossible de vous déconnecter. Veuillez réessayer.",
  },
};

export const defaultMessages = {
  en: {
    title: "Sign in",
    description: "Enter your email to continue.",
    signingInAs: "Signing in as",
    back: "Back",
    email: "Email",
    password: "Password",
    code: "Email code",
    continue: "Continue",
    verify: "Verify code",
    resend: "Resend code",
    countdown: "Resend in {seconds}s",
    expiry: "Your code expires 5 minutes after it's sent.",
    forgot: "Forgot password?",
    google: "Continue with Google",
    or: "Or",
    sso: "Single sign-on",
    lastUsed: "Last used",
    config: "Could not load sign-in methods.",
    waiting: "Loading sign-in methods…",
    noMethods: "No authentication methods are enabled for this application.",
    emailError: "Enter a valid email address.",
    passwordError: "Enter your password.",
    codeError: "Enter a valid verification code.",
    sendError: "Unable to send the email code.",
    resetError: "Unable to send password reset email.",
    ssoError:
      "Could not sign in with company SSO. Check your work email or try another sign-in method.",
    failed: "Unable to sign in. Check your information and try again.",
    credentials: "Invalid email or password.",
    network:
      "We couldn't reach the server. Check your connection and try again.",
    rateLimited: "Too many attempts. Please wait a moment before trying again.",
    unavailable:
      "The authentication service is temporarily unavailable. Please try again.",
  },
  fr: {
    title: "Connexion",
    description: "Saisissez votre courriel pour continuer.",
    signingInAs: "Connexion avec",
    back: "Retour",
    email: "Courriel",
    password: "Mot de passe",
    code: "Code par courriel",
    continue: "Continuer",
    verify: "Vérifier le code",
    resend: "Renvoyer le code",
    countdown: "Renvoyer dans {seconds}s",
    expiry: "Votre code expire 5 minutes après son envoi.",
    forgot: "Mot de passe oublié?",
    google: "Continuer avec Google",
    or: "Ou",
    sso: "Authentification unique",
    lastUsed: "Dernière méthode utilisée",
    config: "Impossible de charger les méthodes de connexion.",
    waiting: "Chargement des méthodes de connexion…",
    noMethods:
      "Aucune méthode d’authentification n’est activée pour cette application.",
    emailError: "Saisissez une adresse courriel valide.",
    passwordError: "Saisissez votre mot de passe.",
    codeError: "Saisissez un code de vérification valide.",
    sendError: "Impossible d’envoyer le code par courriel.",
    resetError: "Impossible d’envoyer le courriel de réinitialisation.",
    ssoError:
      "Impossible de vous connecter avec l’authentification unique. Vérifiez votre courriel professionnel ou essayez une autre méthode.",
    failed:
      "Impossible de se connecter. Vérifiez vos renseignements et réessayez.",
    credentials: "Courriel ou mot de passe invalide.",
    network:
      "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    rateLimited:
      "Trop de tentatives. Veuillez patienter un moment avant de réessayer.",
    unavailable:
      "Le service d’authentification est temporairement indisponible. Veuillez réessayer.",
  },
} as const;
