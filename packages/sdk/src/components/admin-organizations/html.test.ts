import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlServer } from "effect/ui/html";
import { Preview } from "./html.preview.js";

it.effect(
  "loads fixture organization rows through the HTML auth and table providers",
  () =>
    Effect.gen(function* () {
      const { html, failures } = yield* HtmlServer.renderToHtml(Preview, {
        locale: "en",
      });
      expect(failures).toEqual([]);
      expect(html).toContain("demo-studio");
      expect(html).toContain("John Doe");
    }),
);
