import { expect, it } from "@effect/vitest";
import type { AdminOrganization } from "../../admin/schema.js";
import { noParentOrganization, organizationFormIssue, organizationParentOptions } from "./index.js";

const organization = (id: string, extra: Partial<AdminOrganization> = {}): AdminOrganization => ({
  id,
  name: id,
  slug: id,
  createdAt: new Date(0),
  ...extra,
});

it("only offers top-level organizations other than the one being edited", () => {
  const current = organization("current");
  expect(
    organizationParentOptions(
      [
        current,
        organization("parent"),
        organization("nested", { parentId: "parent" }),
        organization("personal", { userId: "user" }),
      ],
      current,
      "None",
    ).map(({ value }) => value),
  ).toEqual([noParentOrganization, "parent"]);
});

it("validates the normalized payload, including an empty generated slug", () => {
  expect(organizationFormIssue({ name: "  ", slug: "valid" })).toBe("invalidName");
  expect(organizationFormIssue({ name: "!!!", slug: "" })).toBe("invalidSlug");
  expect(organizationFormIssue({ name: "  Example Organization ", slug: "" })).toBeUndefined();
});
