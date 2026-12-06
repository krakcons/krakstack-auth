import { createFileRoute } from "@tanstack/react-router";
import { AdminUsersTable } from "@krak-stack/auth/admin-users/react";
import { Schema } from "effect";
import { useState } from "react";

import { Query, QueryStandard } from "@krak-stack/registry/query";
import { SidebarPageHeader } from "@krak-stack/registry/sidebar-layout";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/admin/users")({
  validateSearch: QueryStandard,
  component: UsersPage,
});

function UsersPage() {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  const [total, setTotal] = useState(0);

  return (
    <>
      <SidebarPageHeader
        title={m.admin_users_title()}
        description={`${m.admin_users_description()} ${total === 1 ? m.admin_users_count_single() : m.admin_users_count({ count: total.toString() })}`}
        badge={{ label: m.admin_badge_admin() }}
      />
      <AdminUsersTable
        search={search}
        onTotalChange={setTotal}
        onSearchChange={(nextSearch) =>
          void navigate({
            search: Schema.encodeSync(Query)(nextSearch),
          })
        }
      />
    </>
  );
}
