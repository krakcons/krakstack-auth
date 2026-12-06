import { Schema } from "effect";
import { Command, Component } from "effect/ui";
import {
  apiKeyReferrers,
  apiKeyUsagePercent,
  formatApiKeyWindow,
} from "../api-key.js";
import {
  apiKeyCopy,
  apiKeyTarget,
  ListManagedApiKeys,
} from "../api-key-management/index.js";
import {
  ApiKeyTarget,
  type ApiKeySummary,
} from "../api-key-management/schema.js";
import {
  ApiKeysTableEvent,
  ApiKeysTableMessage,
  ApiKeysTableProps,
} from "./schema.js";

class RefreshApiKeys extends Command.Service<RefreshApiKeys>()(
  "auth/RefreshApiKeys",
  { args: ApiKeyTarget.fields, success: Component.Noop },
) {
  static live = this.toLayer((target) => ListManagedApiKeys.invalidate(target));
}

export const apiKeysTableLayers = [
  ListManagedApiKeys.live,
  RefreshApiKeys.live,
] as const;

export const apiKeysTableOptions = {
  name: "ApiKeysTable",
  props: ApiKeysTableProps,
  model: Schema.Null,
  message: ApiKeysTableMessage,
  events: ApiKeysTableEvent,
  queries: {
    keys: {
      query: ListManagedApiKeys,
      args: ({ props }: { props: ApiKeysTableProps }) => apiKeyTarget(props),
      restore: false,
      dropPrevious: true,
    },
  },
  restore: false,
} as const;

type Message = typeof ApiKeysTableMessage.Type;
const update: (
  context: Component.Update<
    null,
    Message,
    ApiKeysTableEvent,
    ApiKeysTableProps,
    {
      keys: Component.QueryOne<typeof ListManagedApiKeys>;
    }
  >,
  message: Message,
) => null | Component.Step<null, Message, ApiKeysTableEvent, RefreshApiKeys> =
  Component.define(apiKeysTableOptions).update({
    Refresh: ($) => $.run(RefreshApiKeys.make(apiKeyTarget($.props))),
    Requested: ($, { event }) => {
      if ($.props.pending) return $.model;
      const allowed =
        event._tag === "Edit" ? $.props.canEdit : $.props.canDelete;
      return allowed ? $.emit(event) : $.model;
    },
  });

export const apiKeysTableBehaviours = {
  init: () => null,
  update,
};

export const apiKeysTableRefreshLayer = RefreshApiKeys.live;

export const apiKeysTableViewData = (props: ApiKeysTableProps) => {
  const { messages: m, locale } = apiKeyCopy(props);
  const organization = props.scope === "organization";
  return {
    locale,
    label: m.user_api_keys_title(),
    edit: m.user_api_key_edit_title(),
    delete: m.user_delete(),
    loading: m.user_loading(),
    empty: m.table_empty(),
    error: m.user_api_keys_load_error(),
    exportName: organization
      ? `${props.organizationSlug ?? props.ownerId}-api-keys`
      : m.user_api_keys_export_file_name(),
    headers: {
      name: m.user_api_key_name(),
      status: m.user_api_key_status(),
      origins: m.user_api_key_referrers_column(),
      limit: m.user_api_key_rate_limit(),
      permissions: m.user_api_key_permissions(),
    },
    emptyOrigins: m.user_api_key_referrers_any(),
    emptyPermissions: m.user_api_key_no_permissions(),
    row: (key: ApiKeySummary) => {
      const item = (value: string) => ({ value, label: value });
      const name = key.name ?? m.user_api_key_hidden();
      const description = !organization
        ? undefined
        : key.start
          ? m.user_api_key_starts_with({ start: key.start })
          : m.user_api_key_hidden();
      const status = key.enabled
        ? m.user_api_key_enabled()
        : m.user_api_key_disabled();
      const limit = !key.rateLimitEnabled
        ? m.user_api_key_disabled()
        : !key.rateLimitMax
          ? m.user_api_key_unlimited()
          : `${key.requestCount}/${key.rateLimitMax} (${apiKeyUsagePercent(key)}%) · ${formatApiKeyWindow(
              key.rateLimitTimeWindow,
              {
                none: m.user_api_key_window_none(),
                windowDays: (count) => m.user_api_key_window_days({ count }),
                windowHours: (count) => m.user_api_key_window_hours({ count }),
                windowMinutes: (count) =>
                  m.user_api_key_window_minutes({ count }),
                windowSeconds: (count) =>
                  m.user_api_key_window_seconds({ count }),
              },
            )}`;
      return {
        name,
        description,
        status,
        limit,
        origins: apiKeyReferrers(key.metadata).map(item),
        permissions: Object.entries(key.permissions ?? {}).flatMap(
          ([project, actions]) =>
            actions.map((action) => item(`${project}:${action}`)),
        ),
      };
    },
  };
};
