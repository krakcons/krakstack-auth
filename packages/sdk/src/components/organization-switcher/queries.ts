import { Effect, Schema } from "effect";
import { Query } from "effect/ui";
import {
  AuthInvitation,
  OrganizationListMembersResponse,
} from "../../auth/schema.js";
import { ExtraAssociatedProjects } from "../../extra/schema.js";
import { OrganizationLocale } from "../../schema.js";
import { authHttpClient } from "../auth-client-api.js";
import { InvitationOrganizationProfile } from "./schema.js";

const args = {
  baseUrl: Schema.optional(Schema.String),
  organizationId: Schema.String,
};
const cache = { staleTime: "1 minute", persist: false } as const;

export class GetInvitationOrganizationProfile extends Query.Service<GetInvitationOrganizationProfile>()(
  "auth/GetInvitationOrganizationProfile",
  {
    args: { ...args, locale: OrganizationLocale },
    success: InvitationOrganizationProfile,
    error: Schema.Defect(),
    staleTime: "5 minutes",
    persist: false,
  },
) {
  static live = this.toLayer(({ baseUrl, organizationId, locale }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) =>
        client.authExtra.getOrganizationPublicProfile({
          query: { organizationId, locale },
        }),
      ),
      Effect.map(({ displayName, icon, logo }) => ({
        displayName,
        image: icon ?? logo,
      })),
    ),
  );
}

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

export const memberDirectoryQuery = {
  query: ListOrganizationMembers,
  dropPrevious: true,
  restore: false,
} as const;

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
