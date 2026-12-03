import { useAtomValue } from "@effect/atom-react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useKrakstackAuth } from "@krak-stack/auth/auth-provider/react";
import { OrganizationSwitcher } from "@krak-stack/auth/organization-switcher/react";
import { UserButton } from "@krak-stack/auth/user-button/react";
import { AsyncResult } from "effect/reactivity";

import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LocaleSwitcher } from "@krak-stack/registry/locale-switcher";
import { setLocale } from "@/paraglide/runtime";
import { m } from "@/paraglide/messages";
import { AuthApiClient, authBaseUrl } from "@/services/auth/client";

const previewApiKeyPermissions = {
  projects: ["read", "create", "update", "delete"],
  users: ["read", "invite", "update"],
  billing: ["read", "manage"],
} as const;

export const Route = createFileRoute("/previews")({
  ssr: false,
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  component: AuthPreviews,
});

function AuthPreviews() {
  return (
    <main className="bg-muted/30 relative flex min-h-screen justify-center overflow-hidden px-4 pt-20 pb-10 sm:px-6">
      <div className="absolute top-4 right-4 flex items-center gap-2 sm:top-6 sm:right-6">
        <ThemeToggle />
        <LocaleSwitcher
          onLocaleChange={(locale) => setLocale(locale === "fr" ? "fr" : "en")}
        />
      </div>
      <div className="flex w-full max-w-xl flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>{m.organization_switcher_preview_title()}</CardTitle>
            <CardDescription>
              {m.organization_switcher_preview_description()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex min-w-0 items-center justify-between gap-2">
              <OrganizationSwitcher
                baseUrl={authBaseUrl}
                className="w-full max-w-xs min-w-0"
                apiKeyPermissions={previewApiKeyPermissions}
                renderUnauthenticated={PreviewSignIn}
              />
              <UserButton
                baseUrl={authBaseUrl}
                apiKeyPermissions={previewApiKeyPermissions}
              />
            </div>
          </CardContent>
        </Card>
        <FiveOrganizationSwitcherPreview />
      </div>
    </main>
  );
}

function FiveOrganizationSwitcherPreview() {
  const auth = useKrakstackAuth();
  const session = auth && AsyncResult.getOrElse(auth.sessionResult, () => null);
  const organizations = AsyncResult.getOrElse(
    useAtomValue(
      AuthApiClient.query("auth", "organizationList", {
        timeToLive: "1 minute",
        reactivityKeys: ["auth-organizations"],
      }),
    ),
    () => null,
  );
  const activeOrganization = AsyncResult.getOrElse(
    useAtomValue(
      AuthApiClient.query("auth", "organizationGetFull", {
        query: {
          organizationId: session?.session.activeOrganizationId ?? undefined,
        },
        timeToLive: "1 minute",
        reactivityKeys: ["auth-session"],
      }),
    ),
    () => null,
  );
  const allowedOrganizationIds = organizations
    ? [
        ...(activeOrganization ? [activeOrganization.id] : []),
        ...organizations
          .filter((organization) => organization.id !== activeOrganization?.id)
          .map((organization) => organization.id),
      ].slice(0, 6)
    : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.organization_switcher_five_preview_title()}</CardTitle>
        <CardDescription>
          {m.organization_switcher_five_preview_description()}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <OrganizationSwitcher
          baseUrl={authBaseUrl}
          className="w-full max-w-xs min-w-0"
          apiKeyPermissions={previewApiKeyPermissions}
          {...(allowedOrganizationIds ? { allowedOrganizationIds } : {})}
          renderUnauthenticated={() => null}
        />
      </CardContent>
    </Card>
  );
}

function PreviewSignIn() {
  return (
    <a className={buttonVariants()} href="/sign-in?callbackURL=%2Fpreviews">
      {m.auth_sign_in()}
    </a>
  );
}
