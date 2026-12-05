import { describe, expect, it } from "@effect/vitest";
import { AdminListQuery } from "@krak-stack/auth/admin";
import { DEFAULT_PAGE_SIZE } from "@krak-stack/registry/query";
import { Schema } from "effect";

import { AdminListRequest } from "./schema";

describe("AdminListRequest", () => {
  it("keeps numeric pagination defaults and structured sorting at the SQL boundary", () => {
    const query = Schema.decodeSync(Schema.toCodecStringTree(AdminListQuery))({
      sort: "-name",
      projectId: "project-1",
    });
    expect(Schema.encodeSync(AdminListRequest)(query)).toEqual({
      page: 0,
      pageSize: DEFAULT_PAGE_SIZE,
      sort: [{ id: "name", direction: "desc" }],
      projectId: "project-1",
    });
  });
});
