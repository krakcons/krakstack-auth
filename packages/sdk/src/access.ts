import {
  CurrentActor,
  Forbidden,
  defineProjectAccess as defineRegistryAccess,
  permission,
  type ApiKeyOwner,
  type Policy,
} from "@krak-stack/registry/access";
import { Effect, Schema } from "effect";

import { parseRoleList } from "./roles.js";

export const ApiKeyPermissionGrant = Schema.Record(
  Schema.String,
  Schema.Array(Schema.String),
).annotate({
  identifier: "ApiKeyPermissionGrant",
  title: "API key permission grant",
  description: "Resource and action permissions assigned to an API key.",
});

export type ApiKeyPermissionGrant = typeof ApiKeyPermissionGrant.Type;

export const actorUserId = CurrentActor.pipe(
  Effect.flatMap(({ actor }) => {
    if (actor.type === "user") return Effect.succeed(actor.userId);
    if (actor.owner.type === "user") return Effect.succeed(actor.owner.userId);
    return Effect.fail(new Forbidden());
  }),
);

type ProjectPermission<
  Project extends string,
  Action extends string,
> = `${Project}:${Action}`;

export type ProjectAccessDefinition<
  Project extends string = string,
  Action extends string = string,
> = {
  readonly project: Project;
  readonly actions: ReadonlyArray<Action>;
  readonly roles: Readonly<Record<string, ReadonlyArray<Action> | undefined>>;
  readonly apiKeys: {
    readonly user: ReadonlyArray<Action>;
    readonly organization: ReadonlyArray<Action>;
  };
  readonly qualify: (action: Action) => ProjectPermission<Project, Action>;
  readonly permission: (action: Action) => Policy;
  readonly permissionsForRoles: (
    roles: typeof Schema.Unknown.Type,
  ) => ReadonlySet<ProjectPermission<Project, Action>>;
  readonly permissionsForGrant: (
    grant: ApiKeyPermissionGrant | null | undefined,
  ) => ReadonlySet<ProjectPermission<Project, Action>>;
  readonly permissionsForUserKey: (input: {
    readonly grant: ApiKeyPermissionGrant | null | undefined;
    readonly roles: typeof Schema.Unknown.Type;
  }) => ReadonlySet<ProjectPermission<Project, Action>>;
  readonly decodeGrant: (
    input: typeof Schema.Unknown.Type,
  ) => Effect.Effect<
    ReadonlySet<ProjectPermission<Project, Action>>,
    Schema.SchemaError
  >;
  readonly encodeGrant: (
    actions: ReadonlyArray<Action>,
  ) => ApiKeyPermissionGrant;
  readonly apiKeyPermissions: {
    readonly user: ApiKeyPermissionGrant;
    readonly organization: ApiKeyPermissionGrant;
  };
  readonly actorForUser: (input: {
    readonly userId: string;
    readonly organizationId: string | null;
    readonly roles: typeof Schema.Unknown.Type;
  }) => CurrentActor;
  readonly actorForApiKey: (input: {
    readonly apiKeyId: string;
    readonly owner: ApiKeyOwner;
    readonly grant: ApiKeyPermissionGrant | null | undefined;
  }) => CurrentActor;
};

export type ProjectAccessCatalog = Pick<
  ProjectAccessDefinition,
  "project" | "roles" | "apiKeyPermissions"
>;

export type ProjectAccessLabelCatalog = {
  readonly project: string;
  readonly roles: Readonly<Record<string, string | undefined>>;
  readonly permissions: Readonly<
    Record<
      string,
      {
        readonly label: string;
        readonly actions: Readonly<Record<string, string>>;
      }
    >
  >;
};

type PermissionResource<Action extends string> =
  Action extends `${infer Resource}:${string}` ? Resource : Action;

type PermissionAction<
  Action extends string,
  Resource extends string,
> = Action extends `${Resource}:${infer Value}` ? Value : never;

export type ProjectAccessLabels<
  Action extends string = string,
  Role extends string = string,
> = {
  readonly project: string;
  readonly roles: Readonly<Partial<Record<Role, string>>>;
  readonly permissions: {
    readonly [Resource in PermissionResource<Action>]: {
      readonly label: string;
      readonly actions: Readonly<
        Record<PermissionAction<Action, Resource>, string>
      >;
    };
  };
};

export type ProjectAccessConfig<
  Project extends string,
  Permissions extends ReadonlyArray<string>,
> = {
  readonly project: Project;
  readonly permissions: Permissions;
  readonly roles: Readonly<
    Record<string, ReadonlyArray<Permissions[number]> | undefined>
  >;
  readonly apiKeys?: {
    readonly user?: ReadonlyArray<Permissions[number]>;
    readonly organization?: ReadonlyArray<Permissions[number]>;
  };
};

const intersection = <A>(
  left: ReadonlySet<A>,
  right: ReadonlySet<A>,
): ReadonlySet<A> =>
  new Set(Array.from(left).filter((item) => right.has(item)));

const roleList = (input: typeof Schema.Unknown.Type): ReadonlyArray<string> =>
  Array.isArray(input)
    ? input.flatMap((role) => parseRoleList(role))
    : parseRoleList(input);

export const defineProjectAccess = <
  const Project extends string,
  const Permissions extends ReadonlyArray<string>,
>(
  config: ProjectAccessConfig<Project, Permissions>,
): ProjectAccessDefinition<Project, Permissions[number]> => {
  type Action = Permissions[number];
  type QualifiedPermission = ProjectPermission<Project, Action>;

  const registryAccess = defineRegistryAccess(config);
  const allowedActions = new Set<Action>(config.permissions);
  const isAction = (action: string): action is Action =>
    config.permissions.some((allowed) => allowed === action);
  const QualifiedPermissionSchema = Schema.TemplateLiteral([
    Schema.Literal(config.project),
    Schema.Literal(":"),
    Schema.Literals(config.permissions),
  ]);
  const qualify = (action: Action): QualifiedPermission =>
    Schema.decodeUnknownSync(QualifiedPermissionSchema)(
      `${config.project}:${action}`,
    );

  const permissionsForActions = (
    actions: Iterable<Action>,
  ): ReadonlySet<QualifiedPermission> =>
    new Set(Array.from(actions, (action) => qualify(action)));

  const permissionsForRoles = (
    input: typeof Schema.Unknown.Type,
  ): ReadonlySet<QualifiedPermission> =>
    registryAccess.permissionsForRoles(roleList(input));

  const permissionsForGrant = (
    grant: ApiKeyPermissionGrant | null | undefined,
  ): ReadonlySet<QualifiedPermission> => {
    const actions = (grant?.[config.project] ?? []).filter(isAction);
    return permissionsForActions(actions);
  };

  const encodeGrant = (
    actions: ReadonlyArray<Action>,
  ): ApiKeyPermissionGrant => ({
    [config.project]: actions.filter((action) => allowedActions.has(action)),
  });

  const userApiKeyActions = (config.apiKeys?.user ?? []).filter((action) =>
    allowedActions.has(action),
  );
  const organizationApiKeyActions = (config.apiKeys?.organization ?? []).filter(
    (action) => allowedActions.has(action),
  );
  const actorForUser = (input: {
    readonly userId: string;
    readonly organizationId: string | null;
    readonly roles: unknown;
  }): CurrentActor => {
    const roles = roleList(input.roles);
    return {
      actor: {
        type: "user",
        userId: input.userId,
        organizationId: input.organizationId,
        roles,
      },
      organizationId: input.organizationId,
      permissions: permissionsForRoles(roles),
    };
  };

  const actorForApiKey = (input: {
    readonly apiKeyId: string;
    readonly owner: ApiKeyOwner;
    readonly grant: ApiKeyPermissionGrant | null | undefined;
  }): CurrentActor => {
    const keyPermissions = permissionsForGrant(input.grant);
    const permissions = (() => {
      switch (input.owner.type) {
        case "user":
          return intersection(
            intersection(
              permissionsForRoles(input.owner.roles),
              permissionsForActions(userApiKeyActions),
            ),
            keyPermissions,
          );
        case "organization":
          return intersection(
            permissionsForActions(organizationApiKeyActions),
            keyPermissions,
          );
      }
    })();

    return {
      actor: {
        type: "apiKey",
        apiKeyId: input.apiKeyId,
        owner: input.owner,
      },
      organizationId: input.owner.organizationId,
      permissions,
    };
  };

  return {
    project: config.project,
    actions: config.permissions,
    roles: config.roles,
    apiKeys: {
      user: userApiKeyActions,
      organization: organizationApiKeyActions,
    },
    qualify,
    permission: (action) => permission(qualify(action)),
    permissionsForRoles,
    permissionsForGrant,
    permissionsForUserKey: ({ grant, roles }) =>
      intersection(
        intersection(
          permissionsForRoles(roles),
          permissionsForActions(userApiKeyActions),
        ),
        permissionsForGrant(grant),
      ),
    decodeGrant: (input) =>
      Schema.decodeUnknownEffect(ApiKeyPermissionGrant)(input).pipe(
        Effect.map(permissionsForGrant),
      ),
    encodeGrant,
    apiKeyPermissions: {
      user: encodeGrant(userApiKeyActions),
      organization: encodeGrant(organizationApiKeyActions),
    },
    actorForUser,
    actorForApiKey,
  };
};

export const defineProjectAccessLabels = <
  const Action extends string,
  const Role extends string,
>(
  _access: {
    readonly actions: ReadonlyArray<Action>;
    readonly roles: Readonly<Record<Role, ReadonlyArray<Action> | undefined>>;
  },
  labels: ProjectAccessLabels<Action, Role>,
) => labels;
