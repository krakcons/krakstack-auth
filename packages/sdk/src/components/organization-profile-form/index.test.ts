import { expect, it } from "@effect/vitest";
import { previewSession } from "../auth-preview-data.fixture.js";
import { profileEditScope, profileEditTarget } from "./index.js";
import { prepareProfile } from "./payload.js";

it("only defaults to the matching active profile and preserves explicit edit targets", () => {
  const fixture = previewSession("en");
  const active = { id: "team", name: "Team", slug: "team" };
  const provider = {
    baseUrl: "https://primary.example.invalid",
    session: {
      ...fixture,
      session: { ...fixture.session, activeOrganizationId: active.id },
    },
  };
  const baseUrl = "https://other.example.invalid";
  expect(
    profileEditTarget(
      {},
      profileEditScope({}, provider).organizationId,
      active,
    ),
  ).toBe(active);
  expect(
    profileEditTarget({}, profileEditScope({}, provider).organizationId, {
      ...active,
      id: "stale",
    }),
  ).toBeUndefined();
  expect(
    profileEditTarget(
      { baseUrl },
      profileEditScope({ baseUrl }, provider).organizationId,
      active,
    ),
  ).toBeUndefined();
  expect(
    profileEditTarget({ baseUrl, organization: active }, undefined, null),
  ).toBe(active);
});

it("requires a name in either language and preserves other metadata on edit", () => {
  expect(prepareProfile({ enName: "", frName: " ", slug: "" }, "fr")).toEqual({
    issue: "name",
  });
  expect(
    prepareProfile({ enName: "Updated", frName: "", slug: "" }, "fr", {
      id: "a",
      name: "Original",
      slug: "original",
      metadata: {
        integration: true,
        translations: [{ locale: "en", name: "Original", icon: "logo.svg" }],
      },
    }),
  ).toMatchObject({
    organizationId: "a",
    name: "Updated",
    slug: "updated",
    metadata: {
      integration: true,
      translations: [{ locale: "en", name: "Updated", icon: "logo.svg" }],
    },
  });
});
