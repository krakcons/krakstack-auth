import { expect, it } from "@effect/vitest";
import { apiKeyFormBehaviours, apiKeyFormSubmission } from "./index.js";
import type { ApiKeyFormProps } from "./schema.js";

const target = {
  scope: "organization",
  ownerId: "org-1",
  permissions: { app: ["project:read", "project:read"] },
} satisfies ApiKeyFormProps;

it("uses fresh drafts per key and discards grants outside the current catalog", () => {
  const props: ApiKeyFormProps = {
    ...target,
    keyData: {
      id: "key-1",
      enabled: false,
      name: "Existing",
      start: "fixture_",
      metadata: { allowedOrigins: ["https://app.example"] },
      permissions: { app: ["project:read", "project:write"], old: ["project:read"] },
      rateLimitEnabled: false,
      rateLimitMax: null,
      rateLimitTimeWindow: null,
      requestCount: 0,
    },
  };
  const { draft } = apiKeyFormBehaviours.init({ props });
  expect(draft).toEqual({
    name: "Existing",
    enabled: false,
    referrers: "https://app.example",
    selected: { '["app","project:read"]': true },
  });
  expect(apiKeyFormBehaviours.init({ props: target }).draft.selected).toEqual({});
  expect(
    apiKeyFormSubmission(props, {
      ...draft,
      name: " Renamed ",
      selected: { '["app","project:write"]': true, '["old","project:read"]': true },
    }),
  ).toEqual({
    write: {
      _tag: "Edit",
      keyId: "key-1",
      fields: {
        name: "Renamed",
        enabled: false,
        referrers: ["https://app.example"],
        permissions: { app: [] },
      },
    },
  });
});
