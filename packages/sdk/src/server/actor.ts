import { CurrentActor } from "@krak-stack/registry/access";
import { Effect, Layer, Schema } from "effect";
import { HttpApiError, HttpApiMiddleware } from "effect/http-api";

import {
  ApiKeyPermissionGrant,
  type ProjectAccessDefinition,
} from "../access.js";
import { parseRoleList } from "../roles.js";
import { AuthService } from "../service.js";

const activeMemberRoles = ({
  organizationId,
  userId,
}: {
  organizationId: string;
  userId: string;
}) =>
  Effect.gen(function* () {
    const auth = yield* AuthService;
    const role = yield* auth
      .getActiveMemberRole({ organizationId, userId })
      .pipe(Effect.mapError(() => new HttpApiError.Forbidden({})));
    return parseRoleList(role);
  });

const resolveCurrentActor = <Project extends string, Action extends string>(
  access: ProjectAccessDefinition<Project, Action>,
  allowNoOrganization = false,
) =>
  Effect.gen(function* () {
    const auth = yield* AuthService;
    const session = yield* auth.requireSession();

    if (session.authMethod.type === "apiKey") {
      const apiKey = session.authMethod.apiKey;
      const grant = yield* Schema.decodeEffect(ApiKeyPermissionGrant)(
        apiKey.permissions ?? {},
      ).pipe(Effect.mapError(() => new HttpApiError.Unauthorized({})));

      const organizationId = session.session.activeOrganizationId;
      if (apiKey.configId === "organization") {
        if (!organizationId) return yield* new HttpApiError.Unauthorized({});
        return access.actorForApiKey({
          apiKeyId: apiKey.id,
          owner: { type: "organization", organizationId },
          grant,
        });
      }

      if (apiKey.configId === "user" && session.user) {
        if (!organizationId && !allowNoOrganization) {
          return yield* new HttpApiError.Unauthorized({});
        }
        const roles = organizationId
          ? yield* activeMemberRoles({ organizationId, userId: session.user.id })
          : [];
        return access.actorForApiKey({
          apiKeyId: apiKey.id,
          owner: {
            type: "user",
            userId: session.user.id,
            organizationId: organizationId ?? null,
            roles,
          },
          grant,
        });
      }

      return yield* new HttpApiError.Unauthorized({});
    }

    if (!session.user) return yield* new HttpApiError.Unauthorized({});
    const organizationId = session.session.activeOrganizationId;
    if (!organizationId && !allowNoOrganization) {
      return yield* new HttpApiError.Unauthorized({});
    }
    const roles = organizationId
      ? yield* activeMemberRoles({ organizationId, userId: session.user.id })
      : [];
    return access.actorForUser({
      userId: session.user.id,
      organizationId: organizationId ?? null,
      roles,
    });
  });

class AnyActorRequired extends HttpApiMiddleware.Service<
  AnyActorRequired,
  {
    requires: AuthService;
    provides: CurrentActor;
  }
>()("@krak-stack/auth/ActorRequired", {
  error: [
    HttpApiError.Unauthorized,
    HttpApiError.Forbidden,
    HttpApiError.ServiceUnavailable,
  ],
}) {}

class UnscopedActorAllowed extends HttpApiMiddleware.Service<
  UnscopedActorAllowed,
  { requires: AuthService; provides: CurrentActor }
>()("@krak-stack/auth/ActorRequired/AllowNoOrganization", {
  error: [
    HttpApiError.Unauthorized,
    HttpApiError.Forbidden,
    HttpApiError.ServiceUnavailable,
  ],
}) {}

class UserActorRequired extends HttpApiMiddleware.Service<
  UserActorRequired,
  { requires: AuthService; provides: CurrentActor }
>()("@krak-stack/auth/ActorRequired/User", {
  error: [
    HttpApiError.Unauthorized,
    HttpApiError.Forbidden,
    HttpApiError.ServiceUnavailable,
  ],
}) {}

class ApiKeyActorRequired extends HttpApiMiddleware.Service<
  ApiKeyActorRequired,
  { requires: AuthService; provides: CurrentActor }
>()("@krak-stack/auth/ActorRequired/ApiKey", {
  error: [
    HttpApiError.Unauthorized,
    HttpApiError.Forbidden,
    HttpApiError.ServiceUnavailable,
  ],
}) {}

class UserApiKeyActorRequired extends HttpApiMiddleware.Service<
  UserApiKeyActorRequired,
  { requires: AuthService; provides: CurrentActor }
>()("@krak-stack/auth/ActorRequired/ApiKey/User", {
  error: [
    HttpApiError.Unauthorized,
    HttpApiError.Forbidden,
    HttpApiError.ServiceUnavailable,
  ],
}) {}

class OrganizationApiKeyActorRequired extends HttpApiMiddleware.Service<
  OrganizationApiKeyActorRequired,
  { requires: AuthService; provides: CurrentActor }
>()("@krak-stack/auth/ActorRequired/ApiKey/Organization", {
  error: [
    HttpApiError.Unauthorized,
    HttpApiError.Forbidden,
    HttpApiError.ServiceUnavailable,
  ],
}) {}

export type ActorConstraint =
  | { readonly type: "user" }
  | {
      readonly type: "apiKey";
      readonly ownerType?: "user" | "organization" | undefined;
    };

const matchesConstraint = (
  actor: CurrentActor,
  constraint: ActorConstraint | undefined,
) => {
  if (!constraint) return true;
  if (constraint.type === "user") return actor.actor.type === "user";
  return (
    actor.actor.type === "apiKey" &&
    (!constraint.ownerType || actor.actor.owner.type === constraint.ownerType)
  );
};

const requiredActor = <Project extends string, Action extends string>(
  access: ProjectAccessDefinition<Project, Action>,
  constraint?: ActorConstraint,
) =>
  resolveCurrentActor(access).pipe(
    Effect.filterOrFail(
      (actor) => matchesConstraint(actor, constraint),
      () => new HttpApiError.Forbidden({}),
    ),
  );

const withCurrentActor = <A, E, R>(
  httpEffect: Effect.Effect<A, E, R | CurrentActor>,
  actor: CurrentActor,
) => {
  const roles =
    actor.actor.type === "user"
      ? actor.actor.roles
      : actor.actor.owner.type === "user"
        ? actor.actor.owner.roles
        : [];
  // These are verified active-organization roles, never the global user.role.
  return Effect.gen(function* () {
    yield* Effect.annotateCurrentSpan({ "user.roles": roles });
    return yield* httpEffect.pipe(
      Effect.provideService(CurrentActor, actor),
      Effect.annotateLogs({ "user.roles": roles }),
      Effect.annotateSpans({ "user.roles": roles }),
    );
  });
};

export function ActorRequired(): typeof AnyActorRequired;
export function ActorRequired(options: {
  readonly allowNoOrganization: true;
}): typeof UnscopedActorAllowed;
export function ActorRequired(constraint: {
  readonly type: "user";
}): typeof UserActorRequired;
export function ActorRequired(constraint: {
  readonly type: "apiKey";
  readonly ownerType: "user";
}): typeof UserApiKeyActorRequired;
export function ActorRequired(constraint: {
  readonly type: "apiKey";
  readonly ownerType: "organization";
}): typeof OrganizationApiKeyActorRequired;
export function ActorRequired(constraint: {
  readonly type: "apiKey";
}): typeof ApiKeyActorRequired;
export function ActorRequired(
  constraint?: ActorConstraint | { readonly allowNoOrganization: true },
) {
  if (!constraint) return AnyActorRequired;
  if ("allowNoOrganization" in constraint) return UnscopedActorAllowed;
  if (constraint.type === "user") return UserActorRequired;
  if (constraint.ownerType === "user") return UserApiKeyActorRequired;
  if (constraint.ownerType === "organization") {
    return OrganizationApiKeyActorRequired;
  }
  return ApiKeyActorRequired;
}

const actorRequiredLayer = <Project extends string, Action extends string>(
  access: ProjectAccessDefinition<Project, Action>,
) =>
  Layer.mergeAll(
    Layer.succeed(AnyActorRequired, (httpEffect) =>
      requiredActor(access).pipe(
        Effect.flatMap((actor) => withCurrentActor(httpEffect, actor)),
      ),
    ),
    Layer.succeed(UnscopedActorAllowed, (httpEffect) =>
      resolveCurrentActor(access, true).pipe(
        Effect.flatMap((actor) => withCurrentActor(httpEffect, actor)),
      ),
    ),
    Layer.succeed(UserActorRequired, (httpEffect) =>
      requiredActor(access, { type: "user" }).pipe(
        Effect.flatMap((actor) => withCurrentActor(httpEffect, actor)),
      ),
    ),
    Layer.succeed(ApiKeyActorRequired, (httpEffect) =>
      requiredActor(access, { type: "apiKey" }).pipe(
        Effect.flatMap((actor) => withCurrentActor(httpEffect, actor)),
      ),
    ),
    Layer.succeed(UserApiKeyActorRequired, (httpEffect) =>
      requiredActor(access, { type: "apiKey", ownerType: "user" }).pipe(
        Effect.flatMap((actor) => withCurrentActor(httpEffect, actor)),
      ),
    ),
    Layer.succeed(OrganizationApiKeyActorRequired, (httpEffect) =>
      requiredActor(access, {
        type: "apiKey",
        ownerType: "organization",
      }).pipe(Effect.flatMap((actor) => withCurrentActor(httpEffect, actor))),
    ),
  );

ActorRequired.layer = actorRequiredLayer;
