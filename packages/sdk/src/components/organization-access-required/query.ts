import { Effect, Schema } from "effect";
import { Query } from "effect/ui";
import { authHttpClient } from "../auth-client-api.js";

export class GetOrganizationAccessAccount extends Query.Service<GetOrganizationAccessAccount>()(
  "auth/GetOrganizationAccessAccount",
  {
    args: { baseUrl: Schema.optional(Schema.String) },
    success: Schema.NullOr(Schema.String),
    error: Schema.Literal("SessionUnavailable"),
    staleTime: 0,
    persist: false,
  },
) {
  static live = GetOrganizationAccessAccount.toLayer(({ baseUrl }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) => client.auth.getSession({ query: {} })),
      Effect.map((session) => session?.user.email ?? null),
      Effect.mapError(() => "SessionUnavailable" as const),
    ),
  );
}
