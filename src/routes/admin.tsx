import { Outlet, createFileRoute, redirect, useLocation } from "@tanstack/react-router";
import {
  KeySquare,
  LayoutDashboard,
  Building2,
  FolderKanban,
  Users,
  History,
} from "lucide-react";
import { Suspense } from "react";
import { Effect } from "effect";

import { m } from "@/paraglide/messages";
import { ThemeToggle } from "@/components/theme-toggle";
import { LocaleSwitcher } from "@krak-stack/registry/locale-switcher";
import { setLocale } from "@/paraglide/runtime";
import { Loading } from "@krak-stack/registry/loading";
import {
  SidebarLayout,
  type NavGroup,
  useSidebarLayout,
} from "@krak-stack/registry/sidebar-layout";
import { authBaseUrl, getAuthSession } from "@/services/auth/client";
import { MemberRequired } from "@krak-stack/auth/member-required/react";
import { OrganizationSwitcher } from "@krak-stack/auth/organization-switcher/react";
import { UserButton } from "@krak-stack/auth/user-button/react";

const krakOrganizationId = import.meta.env.VITE_KRAKSTACK_AUTH_ORGANIZATION_ID;
const testApiKeyPermissions = {
  projects: ["read", "create", "update", "delete"],
  users: ["read", "invite", "update"],
  billing: ["read", "manage"],
} as const;

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [{ name: "robots", content: "noindex,nofollow" }],
  }),
  beforeLoad: async ({ location }) => {
    const session = await Effect.runPromise(getAuthSession);

    if (!session?.user) {
      throw redirect({
        href: `/sign-in?${new URLSearchParams({ redirect: location.publicHref })}`,
      });
    }
  },
  component: AdminContent,
});

const adminNavGroups: NavGroup[] = [
  {
    label: m.sidebar_group_manage,
    items: [
      {
        label: m.sidebar_nav_dashboard,
        href: "/admin",
        exact: true,
        icon: LayoutDashboard,
      },
      {
        label: m.sidebar_nav_projects,
        href: "/admin/projects",
        icon: FolderKanban,
      },
      {
        label: m.sidebar_nav_api_keys,
        href: "/admin/api-keys",
        icon: KeySquare,
      },
      { label: m.audit_title, href: "/admin/audit", icon: History },
    ],
  },
  {
    label: m.sidebar_group_admin,
    items: [
      { label: m.sidebar_nav_users, href: "/admin/users", icon: Users },
      {
        label: m.sidebar_nav_organizations,
        href: "/admin/organizations",
        icon: Building2,
      },
    ],
  },
];

function AdminContent() {
  const returnTo = useLocation({ select: (location) => location.publicHref });
  if (!krakOrganizationId) {
    throw new Error("VITE_KRAKSTACK_AUTH_ORGANIZATION_ID is required.");
  }

  return (
    <Suspense fallback={<AdminAccessLoading />}>
      <MemberRequired
        organizationId={krakOrganizationId}
        signInHref={`/sign-in?${new URLSearchParams({ redirect: returnTo })}`}
      >
        <SidebarLayout
          sidebarHeader={<AdminOrganizationSwitcher />}
          headerActions={
            <>
              <ThemeToggle />
              <LocaleSwitcher
                onLocaleChange={(locale) =>
                  setLocale(locale === "fr" ? "fr" : "en")
                }
              />
              <UserButton
                baseUrl={authBaseUrl}
                {...(import.meta.env.DEV
                  ? { apiKeyPermissions: testApiKeyPermissions }
                  : {})}
              />
            </>
          }
          groups={adminNavGroups}
        >
          <Outlet />
        </SidebarLayout>
      </MemberRequired>
    </Suspense>
  );
}

function AdminAccessLoading() {
  return <Loading label={m.admin_checking_access()} variant="centered" />;
}

function AdminOrganizationSwitcher() {
  const { isMobile } = useSidebarLayout();

  return (
    <OrganizationSwitcher
      baseUrl={authBaseUrl}
      messages={{
        organization_member_role_edit: m.organization_member_role_edit(),
        organization_member_role_description:
          m.organization_member_role_description({ name: "{name}" }),
        organization_member_role_save: m.organization_member_role_save(),
      }}
      {...(import.meta.env.DEV
        ? { apiKeyPermissions: testApiKeyPermissions }
        : {})}
      features={{
        organizationCreation: false,
        organizationSwitching: false,
        userInvitations: false,
      }}
      side={isMobile ? "bottom" : "right"}
    />
  );
}
