import { createFileRoute } from "@tanstack/react-router";
import { AdminOrganizationForm } from "@krak-stack/auth/admin-organization-form/react";
import { AdminOrganizationsTable } from "@krak-stack/auth/admin-organizations/react";
import { Plus } from "lucide-react";
import { Schema } from "effect";
import { useState } from "react";

import { Query, QueryStandard } from "@krak-stack/registry/query";
import { SidebarPageHeader } from "@krak-stack/registry/sidebar-layout";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/admin/organizations")({
  validateSearch: QueryStandard,
  component: OrganizationsPage,
});

function OrganizationsPage() {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  const [creatingOrganization, setCreatingOrganization] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <>
      <SidebarPageHeader
        title={m.admin_organizations_title()}
        description={m.admin_organizations_description()}
        badge={{ label: m.admin_badge_admin() }}
        actions={
          <Button onClick={() => setCreatingOrganization(true)}>
            <Plus data-icon="inline-start" />
            {m.admin_create_organization()}
          </Button>
        }
      />
      <AdminOrganizationsTable
        reloadKey={reloadKey}
        search={search}
        onSearchChange={(nextSearch) =>
          void navigate({
            search: Schema.encodeSync(Query)(nextSearch),
          })
        }
      />
      {creatingOrganization ? (
        <Dialog open onOpenChange={setCreatingOrganization}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{m.admin_create_organization()}</DialogTitle>
              <DialogDescription>
                {m.admin_organizations_description()}
              </DialogDescription>
            </DialogHeader>
            <AdminOrganizationForm
              onSubmit={() => {
                setReloadKey((current) => current + 1);
                setCreatingOrganization(false);
              }}
            />
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}
