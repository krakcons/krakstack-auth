import { describe, expect, it } from "@effect/vitest";
import { projectAccessMatrix } from "./index.js";
import { matrixExample } from "./index.preview.js";

describe("project access matrix", () => {
  it("separates role grants from API-key grants and applies localized overrides", () => {
    const { tables, text } = projectAccessMatrix({
      ...matrixExample("fr"),
      locale: "fr-CA",
      messages: { denied: "Refusé" },
    });
    expect(text.allowed).toBe("Autorisé");
    expect(text.denied).toBe("Refusé");
    expect(tables.map(({ rows }) => rows[1]?.cells)).toEqual([
      [
        { id: "owner", allowed: true },
        { id: "viewer", allowed: false },
      ],
      [
        { id: "user", allowed: false },
        { id: "organization", allowed: true },
      ],
    ]);
  });
});
