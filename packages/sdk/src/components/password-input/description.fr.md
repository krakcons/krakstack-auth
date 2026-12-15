# PasswordInput

Utilisez `current-password` pour la connexion et `new-password` pour créer ou modifier un mot de passe. Les deux versions s’intègrent aux formulaires natifs et associent le libellé et les erreurs au champ.

Une action facultative de récupération est disponible uniquement pour les mots de passe actuels. En React, fournissez `onRecoveryRequested`. Avec Effect UI, gérez l’événement `RecoveryRequested`. L’application hôte gère l’envoi et la récupération. Le composant HTML ne stocke pas le mot de passe dans son modèle et ne le transmet pas dans un message Effect UI.
