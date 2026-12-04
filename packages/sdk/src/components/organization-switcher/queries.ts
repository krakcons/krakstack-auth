import { Effect, Schema } from "effect";
import { Query } from "effect/ui";
import {
  AuthInvitation,
  OrganizationListMembersResponse,
  OrganizationSsoConnection,
} from "../../auth/schema.js";
import { ExtraAssociatedProjects } from "../../extra/schema.js";
import { authHttpClient } from "../auth-client-api.js";

const args = {
  baseUrl: Schema.optional(Schema.String),
  organizationId: Schema.String,
};
const cache = { staleTime: "1 minute", persist: false } as const;

export class ListOrganizationMembers extends Query.Service<ListOrganizationMembers>()(
  "auth/ListOrganizationMembers",
  {
    ...cache,
    args,
    success: OrganizationListMembersResponse,
    error: Schema.Defect(),
  },
) {
  static live = this.toLayer(({ baseUrl, organizationId }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.auth.organizationListMembers({ query: { organizationId } }),
      ),
    ),
  );
}

export class ListSentOrganizationInvitations extends Query.Service<ListSentOrganizationInvitations>()(
  "auth/ListSentOrganizationInvitations",
  {
    ...cache,
    args,
    success: Schema.Array(AuthInvitation),
    error: Schema.Defect(),
  },
) {
  static live = this.toLayer(({ baseUrl, organizationId }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.auth.organizationListInvitations({ query: { organizationId } }),
      ),
    ),
  );
}

export class GetOrganizationSecurity extends Query.Service<GetOrganizationSecurity>()(
  "auth/GetOrganizationSecurity",
  {
    ...cache,
    args,
    success: Schema.NullOr(OrganizationSsoConnection),
    error: Schema.Defect(),
  },
) {
  static live = this.toLayer(({ baseUrl, organizationId }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.auth.getOrganizationSso({ query: { organizationId } }),
      ),
    ),
  );
}

export class ListOrganizationProjects extends Query.Service<ListOrganizationProjects>()(
  "auth/ListOrganizationProjects",
  { ...cache, args, success: ExtraAssociatedProjects, error: Schema.Defect() },
) {
  static live = this.toLayer(({ baseUrl, organizationId }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.authExtra.listAssociatedProjects({ query: { organizationId } }),
      ),
    ),
  );
}
