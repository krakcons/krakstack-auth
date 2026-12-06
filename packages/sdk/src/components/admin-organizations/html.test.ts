import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlServer } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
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

it.effect("opens and closes the organization editor without unmounting the table preview", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(Preview, { locale: "en" });
    const actions = HtmlLocator.role("button", { name: "Actions: Example Studio" });
    yield* play.click(actions);
    yield* play.click(HtmlLocator.role("menuitem", { name: "Edit organization" }));
    yield* play.expect(HtmlLocator.role("dialog")).toExist();
    yield* play.click(HtmlLocator.role("button", { name: "Close" }));
    yield* play.expect(HtmlLocator.role("dialog")).toBeAbsent();
    yield* play.expect(actions).toExist();
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
