import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlServer } from "effect/ui/html";
import { Preview } from "./html.preview.js";

describe("HTML permission guard", () => {
  it.effect("renders only the slot whose permission is granted", () =>
    Effect.gen(function* () {
      const { html, failures } = yield* HtmlServer.renderToHtml(Preview, {
        locale: "en",
      });
      expect(failures).toEqual([]);
      expect(html).toContain("The report is visible.");
      expect(html).not.toContain("Publishing is available.");
    }),
  );
});
