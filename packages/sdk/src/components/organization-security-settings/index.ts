import { Effect, Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, Query } from "effect/ui";
import {
  OrganizationSsoConnection,
  type FullAuthOrganization,
  type GetSessionResponse,
} from "../../auth/schema.js";
import { authHttpClient } from "../auth-client-api.js";
import { organizationSsoMessages } from "../organization-sso-messages.js";
import { organizationCapabilities } from "../organization-switcher/index.js";
import {
  Message,
  Model,
  OrganizationSsoFormInput,
  OrganizationSecuritySettingsPropsSchema,
  ScopedSsoSettingsPropsSchema,
  SsoOperation,
  type OrganizationSecuritySettingsProps,
  type ScopedSsoSettingsProps,
} from "./schema.js";

import { organizationScope } from "../organization-scope.js";
import type { SsoSection } from "./schema.js";

export const ssoScope = (
  props: OrganizationSecuritySettingsProps,
  providerBaseUrl: string | undefined,
  session: typeof GetSessionResponse.Type,
  active: FullAuthOrganization | null,
) => {
  const { baseUrl, organizationId } = organizationScope(props, {
    baseUrl: providerBaseUrl,
    session,
  });
  if (!organizationId) return;
  if (props.organizationId) return { baseUrl, organizationId };
  if (!session || active?.id !== organizationId) return;
  const impersonating = Boolean(
    session.session.impersonatedBy ||
    session.session.impersonatedByOrganizationId,
  );
  if (
    organizationCapabilities(active, session.user.id, impersonating)
      .canManageSecurity
  ) {
    return { baseUrl, organizationId };
  }
};

export const ssoCopy = ({
  locale,
  messages,
}: Pick<OrganizationSecuritySettingsProps, "locale" | "messages">) => {
  const defaults =
    organizationSsoMessages[
      locale?.toLowerCase().split("-")[0] === "fr" ? "fr" : "en"
    ];
  return Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => [
      key,
      () => messages?.[key] ?? fallback(),
    ]),
  ) as typeof defaults;
};

const target = {
  baseUrl: OrganizationSecuritySettingsPropsSchema.fields.baseUrl,
  organizationId: Schema.NonEmptyString,
};
const Connection = Schema.NullOr(OrganizationSsoConnection);
export class GetOrganizationSecurity extends Query.Service<GetOrganizationSecurity>()(
  "auth/GetOrganizationSecurity",
  {
    args: target,
    success: Connection,
    error: Schema.Literal("Unavailable"),
    persist: false,
    staleTime: "1 minute",
  },
) {
  static live = this.toLayer(({ baseUrl, organizationId }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap(({ auth }) =>
        auth.getOrganizationSso({ query: { organizationId } }),
      ),
      Effect.mapError(() => "Unavailable" as const),
    ),
  );
}

export class WriteOrganizationSso extends Command.Service<WriteOrganizationSso>()(
  "auth/WriteOrganizationSso",
  { args: { ...target, operation: SsoOperation }, success: Message },
) {
  static live = this.toLayer(({ baseUrl, organizationId, operation }) =>
    Effect.gen(function* () {
      const { auth } = yield* authHttpClient(baseUrl);
      const payload = { organizationId };
      const connection = yield* (() => {
        switch (operation._tag) {
          case "Save":
            return auth.saveOrganizationSso({
              payload: { ...Redacted.value(operation.fields), ...payload },
            });
          case "Verify":
            return auth.verifyOrganizationSso({ payload });
          case "Enable":
            return auth.setOrganizationSsoEnabled({
              payload: { ...payload, enabled: operation.enabled },
            });
          case "Remove":
            return auth
              .deleteOrganizationSso({ payload })
              .pipe(Effect.as(null));
        }
      })();
      yield* GetOrganizationSecurity.invalidate({ baseUrl, organizationId });
      return Message.Completed({ connection });
    }).pipe(Effect.catch(() => Effect.succeed(Message.Failed()))),
  );
}

export const ssoLayers = [
  GetOrganizationSecurity.live,
  WriteOrganizationSso.live,
] as const;
export const decodeOrganizationSsoForm = Schema.decodeUnknownOption(
  OrganizationSsoFormInput,
);
export const ssoSubmission = (
  fields: Readonly<Record<string, unknown>>,
  connection: typeof Connection.Type,
) => {
  const decoded = decodeOrganizationSsoForm({
    ...fields,
    issuer: connection?.issuer ?? fields.issuer,
    domain: connection?.domain ?? fields.domain,
  });
  if (decoded._tag === "None") return Message.Invalid();
  const { clientSecret, ...input } = decoded.value;
  return Message.Requested({
    operation: SsoOperation.Save({
      fields: Redacted.make({
        ...input,
        clientSecret: clientSecret || undefined,
      }),
    }),
  });
};

export const organizationSecuritySettingsOptions = {
  name: "OrganizationSecuritySettings",
  props: ScopedSsoSettingsPropsSchema,
  model: Model,
  message: Message,
  queries: {
    connection: {
      query: GetOrganizationSecurity,
      args: ({ props }: { props: ScopedSsoSettingsProps }) => ({
        baseUrl: props.baseUrl,
        organizationId: props.organizationId,
      }),
      onChange: (
        result: AsyncResult.AsyncResult<typeof Connection.Type, "Unavailable">,
      ) =>
        result._tag === "Success" && !result.waiting
          ? Message.Loaded({ connection: result.value })
          : result._tag === "Failure"
            ? Message.LoadFailed()
            : undefined,
      restore: false,
      dropPrevious: true,
    },
  },
  restore: false,
} as const;

type State = typeof Model.Type;
type Msg = typeof Message.Type;

export const ssoSectionOpen = (model: State, section: typeof SsoSection.Type) =>
  model.sections[section] ??
  (section === "connection"
    ? !model.connection
    : section === "callback"
      ? !model.connection?.enabled
      : true);

const nextConnection = (model: State, connection: State["connection"]) => ({
  connection,
  sections:
    model.connection?.providerId === connection?.providerId
      ? model.sections
      : connection
        ? { callback: !connection.enabled }
        : {},
});

const update: (
  context: Component.Update<
    State,
    Msg,
    never,
    ScopedSsoSettingsProps,
    { readonly connection: Component.QueryOne<typeof GetOrganizationSecurity> }
  >,
  message: Msg,
) => State | Component.Step<State, Msg, never, WriteOrganizationSso> =
  Component.define(organizationSecuritySettingsOptions).update({
    Loaded: ($, { connection }) =>
      $.model.pending
        ? $.model
        : $.evolve({
            ...nextConnection($.model, connection),
            loadFailed: false,
          }),
    LoadFailed: ($) =>
      $.model.connection === undefined
        ? $.evolve({ loadFailed: true })
        : $.model,
    Invalid: ($) => ($.model.pending ? $.model : $.evolve({ failed: true })),
    ConfirmRemoval: ($, { open }) =>
      $.model.pending || !$.model.connection
        ? $.model
        : $.evolve({ confirmingRemoval: open, failed: false }),
    SectionToggled: ($, { section, open }) =>
      $.evolve({ sections: { ...$.model.sections, [section]: open } }),
    Requested: ($, { operation }) => {
      const { model, props } = $;
      if (model.pending || model.connection === undefined) return model;
      if (operation._tag === "Save" && model.confirmingRemoval) return model;
      if (operation._tag !== "Save" && !model.connection) return model;
      if (operation._tag === "Enable" && !model.connection?.domainVerified)
        return model;
      if (operation._tag === "Remove" && !model.confirmingRemoval) return model;
      return $.evolve({
        pending: operation._tag,
        failed: false,
        optimisticEnabled:
          operation._tag === "Enable" ? operation.enabled : undefined,
      }).run(
        WriteOrganizationSso.make({
          baseUrl: props.baseUrl,
          organizationId: props.organizationId,
          operation,
        }),
      );
    },
    Completed: ($, { connection }) =>
      $.evolve({
        ...nextConnection($.model, connection),
        pending: undefined,
        optimisticEnabled: undefined,
        confirmingRemoval: false,
        version:
          $.model.pending === "Save" ? $.model.version + 1 : $.model.version,
      }),
    Failed: ($) =>
      $.evolve({
        pending: undefined,
        optimisticEnabled: undefined,
        failed: true,
      }),
  });

export const organizationSecuritySettingsBehaviours = {
  init: (): State => ({
    loadFailed: false,
    failed: false,
    confirmingRemoval: false,
    sections: {},
    version: 0,
  }),
  update,
};
