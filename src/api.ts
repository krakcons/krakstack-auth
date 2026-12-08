import { ExtraApiGroup } from "@krak-stack/auth/extra";
import { HealthApiGroup } from "@krak-stack/registry/service-health";
import { DocsApiGroup } from "@krak-stack/registry/docs/api";
import { HttpApi, OpenApi } from "effect/http-api";

import { LocaleMiddleware } from "@/lib/localization";
import { AdminApiGroup } from "@/services/admin/api.group";
import { AuditApiGroup } from "@/services/audit/api.group";
import { AdminProjectWebhooksApiGroup } from "@/services/webhooks/api.group";
import { AdminProjectMcpApiGroup } from "@/services/project-mcp/api.group";
import {
  AdminOAuthClientsApiGroup,
  PublicOAuthClientsApiGroup,
} from "@/services/oauth/api.group";
import {
  AdminProjectsApiGroup,
  PublicProjectsApiGroup,
} from "@/services/projects/api.group";

export const AdminApi = HttpApi.make("AdminApi")
  .annotateMerge(
    OpenApi.annotations({
      title: "KrakStack Admin API",
      version: "1.0.0",
      description: "Administrative API for KrakStack authentication services.",
    }),
  )
  .add(AdminApiGroup)
  .add(AuditApiGroup)
  .add(AdminOAuthClientsApiGroup)
  .add(AdminProjectsApiGroup)
  .add(AdminProjectWebhooksApiGroup)
  .add(AdminProjectMcpApiGroup)
  .prefix("/api/auth");

export const FrontendApi = HttpApi.make("FrontendApi")
  .annotateMerge(
    OpenApi.annotations({
      title: "KrakStack Auth API",
      version: "1.0.0",
      description:
        "Frontend API for KrakStack user authentication and browser-facing auth flows.",
    }),
  )
  .add(ExtraApiGroup)
  .add(PublicOAuthClientsApiGroup)
  .add(PublicProjectsApiGroup)
  .middleware(LocaleMiddleware)
  .add(HealthApiGroup)
  .add(DocsApiGroup)
  .prefix("/api");
