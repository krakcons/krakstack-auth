import { useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { Redacted } from "effect";
import { notifyAuthChange } from "../auth-provider/events.js";
import { useAuthFormOptions } from "../auth-form-shared.js";
import { readLoginHint } from "../login-hint.js";
import {
  passwordResetCallbackUrl,
  passwordResetConfirmation,
  passwordResetConfirmationSearch,
  passwordResetSearch,
} from "../password-reset.js";
import { PasswordResetForm } from "./react-form.js";
import type { ResetPasswordProps } from "./schema.js";

export type { ResetPasswordProps } from "./schema.js";

export const ResetPassword = (props: ResetPasswordProps) => {
  const router = useRouter();
  const navigate = useNavigate();
  const search = useRouterState({ select: (state) => state.location.searchStr });
  const { baseUrl, currentLocale: locale } = useAuthFormOptions(props);
  const params = new URLSearchParams(search);
  const token = params.get("token") || undefined;
  const initialEmail = readLoginHint(params);
  const confirmation = token ? undefined : (passwordResetConfirmation(search) ?? undefined);
  const signInSearch = passwordResetSearch(search);
  return (
    <PasswordResetForm
      key={JSON.stringify([token, initialEmail, confirmation?.resetSentAt])}
      baseUrl={baseUrl}
      locale={locale}
      messages={props.messages}
      classes={props.classes}
      token={token ? Redacted.make(token) : undefined}
      initialEmail={initialEmail}
      confirmation={confirmation}
      redirectTo="/reset-password"
      signInHref={router.buildLocation({ to: "/sign-in", search: signInSearch }).publicHref}
      getRedirectTo={(email) => passwordResetCallbackUrl(search, window.location.origin, email)}
      onLinkSent={(email, sentAt) => {
        void navigate({
          to: "/reset-password",
          search: passwordResetConfirmationSearch(search, email, sentAt),
          replace: true,
        });
      }}
      onEmit={() => {
        notifyAuthChange();
        void navigate({ to: "/sign-in", search: signInSearch });
      }}
    />
  );
};
