import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { useState } from "react";
import { AuthProviderView } from "../auth-provider/view.js";
import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { registerOrganizationInvitationsPreview } from "./index.preview.js";
import { OrganizationInvitationsTable } from "./react.js";

export const Preview = ({ locale }: AuthPreviewProps) => {
  const [router] = useState(() => {
    const baseUrl = registerOrganizationInvitationsPreview(locale);
    const routeTree = createRootRoute({
      component: () => (
        <AuthProviderView
          baseUrl={baseUrl}
          loadConfig={false}
          loadActiveOrganization
          publishProjectContext={() => {}}
        >
          <OrganizationInvitationsTable />
        </AuthProviderView>
      ),
    });
    return createRouter({ routeTree, history: createMemoryHistory() });
  });
  return (
    <KrakstackProvider locale={locale} locales={["en", "fr"]}>
      <RouterProvider router={router} />
    </KrakstackProvider>
  );
};
