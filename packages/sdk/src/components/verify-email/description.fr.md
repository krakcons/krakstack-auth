# VerifyEmail

Dans Effect UI, utilisez `VerifyEmailLive` pour le transport d’authentification par défaut. Après l’événement `Verified`, actualisez la session et naviguez depuis l’application hôte. Utilisez `VerifyEmail` avec votre propre couche `RunEmailVerification` si l’application hôte fournit le transport.

Montez `VerifyEmail` sur `/verify-email`. Le formulaire accepte une adresse courriel et un code à six chiffres et permet de demander un nouveau code. Utilisez `defaultRedirectTo` pour définir la destination par défaut après la vérification.
