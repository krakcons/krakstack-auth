import { Schema } from "effect";
import type { ProjectAccessLabels } from "../../access.js";

const Permissions = Schema.Array(Schema.String);

export const ProjectAccessMatrixAccessSchema = Schema.Struct({
  actions: Permissions,
  apiKeys: Schema.Struct({ user: Permissions, organization: Permissions }),
  project: Schema.String,
  roles: Schema.Record(Schema.String, Schema.UndefinedOr(Permissions)),
}).annotate({ identifier: "ProjectAccessMatrixAccess" });

const ProjectAccessMatrixMessagesSchema = Schema.Struct({
  action: Schema.optional(Schema.String),
  allowed: Schema.optional(Schema.String),
  apiKeyPermissions: Schema.optional(Schema.String),
  denied: Schema.optional(Schema.String),
  organizationKey: Schema.optional(Schema.String),
  resource: Schema.optional(Schema.String),
  rolePermissions: Schema.optional(Schema.String),
  userKey: Schema.optional(Schema.String),
}).annotate({ identifier: "ProjectAccessMatrixMessages" });

export const ProjectAccessMatrixPropsSchema = Schema.Struct({
  access: ProjectAccessMatrixAccessSchema,
  labels: Schema.optional(
    Schema.Struct({
      project: Schema.String,
      roles: Schema.Record(Schema.String, Schema.UndefinedOr(Schema.String)),
      permissions: Schema.Record(
        Schema.String,
        Schema.Struct({
          label: Schema.String,
          actions: Schema.Record(Schema.String, Schema.String),
        }),
      ),
    }),
  ),
  locale: Schema.optional(Schema.String),
  messages: Schema.optional(ProjectAccessMatrixMessagesSchema),
}).annotate({ identifier: "ProjectAccessMatrixProps" });

export type ProjectAccessMatrixAccess<Action extends string = string> = Omit<
  typeof ProjectAccessMatrixAccessSchema.Type,
  "actions" | "apiKeys" | "roles"
> & {
  readonly actions: ReadonlyArray<Action>;
  readonly apiKeys: {
    readonly user: ReadonlyArray<Action>;
    readonly organization: ReadonlyArray<Action>;
  };
  readonly roles: Readonly<Record<string, ReadonlyArray<Action> | undefined>>;
};

export type ProjectAccessMatrixMessages = Required<
  typeof ProjectAccessMatrixMessagesSchema.Type
>;
export type ProjectAccessMatrixProps<
  Action extends string = string,
  Role extends string = string,
> = Omit<typeof ProjectAccessMatrixPropsSchema.Type, "access" | "labels"> & {
  readonly access: ProjectAccessMatrixAccess<Action>;
  readonly labels?: ProjectAccessLabels<Action, Role>;
};
