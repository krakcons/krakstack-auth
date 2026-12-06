import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlServer } from "effect/ui/html";
import { Preview } from "./html.preview.js";
import { memberPreview } from "./index.preview.js";

it.effect(
  "shows members without avatars and renders an interactive role list",
  () =>
    Effect.gen(function* () {
      const props = memberPreview("en");
      const { html, failures } = yield* HtmlServer.renderToHtml(Preview, props);
      expect(failures).toEqual([]);
      expect(html).toContain("Jane Doe");
      expect(html).toContain("jane@example.invalid");

      expect(html).toContain('aria-label="View all items: Jane Doe"');
    }),
);
