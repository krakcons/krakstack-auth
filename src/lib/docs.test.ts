import { expect, it } from "@effect/vitest";
import { Docs } from "@krak-stack/registry/docs";
import { Effect } from "effect";
import { docsRuntime } from "./docs.server";

it.skipIf(!process.versions.bun)(
  "indexes translated guides, SDK descriptions, and legacy URLs",
  async () => {
    try {
      const docs = await docsRuntime.runPromise(Docs);
      const catalogs = [];
      for (const locale of ["en", "fr"] as const) {
        const { page, links } = await Effect.runPromise(docs.document(locale));
        expect(page?.path).toBe("/docs");
        expect(links.some(({ slug }) => slug === "quickstart")).toBe(true);
        expect(
          (await Effect.runPromise(docs.document(locale, "access-control")))
            .redirectTo,
        ).toBe("/docs/rbac");
        const signin = await Effect.runPromise(docs.document(locale, "signin"));
        expect(signin.page?.editSource).toBe(
          `packages/sdk/src/components/signin/description.${locale}.md`,
        );
        expect(
          (await Effect.runPromise(docs.search(locale, "oauth"))).some(
            ({ slug }) => slug === "oauth",
          ),
        ).toBe(true);
        catalogs.push(links.map(({ slug }) => slug).sort());
      }
      expect(catalogs[0]).toEqual(catalogs[1]);
    } finally {
      await docsRuntime.dispose();
    }
  },
);
