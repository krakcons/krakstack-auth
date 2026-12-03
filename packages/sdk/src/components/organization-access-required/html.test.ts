import { it } from "@effect/vitest";
import { Effect } from "effect";
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing";
import { OrganizationAccessRequired } from "./html.js";
import { OrganizationAccessEvent } from "./index.js";

it.effect(
  "offers account switching only after the session query finds an account",
  () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(OrganizationAccessRequired, {
        organizationName: "Example workspace",
        signInHref: "/sign-in",
        loadSession: true,
      });
      const button = HtmlLocator.role("button", { name: "Switch account" });
      scene.loaded("account", null).expect(button).toBeAbsent();
      scene
        .loaded("account", "john.doe@example.invalid")
        .expect(button)
        .toExist();
    }),
);

it.effect(
  "blocks switching while pending and allows a retry after failure",
  () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(OrganizationAccessRequired, {
        organizationName: "Example workspace",
        accountEmail: "john.doe@example.invalid",
        signInHref: "/sign-in",
      });
      const button = HtmlLocator.role("button", { name: "Switch account" });
      const alert = HtmlLocator.role("alert");
      const requested = OrganizationAccessEvent.SwitchRequested({
        signInHref: "/sign-in",
      });
      scene.click(button).emitted(requested);
      scene.props((props) => ({ ...props, switchStatus: "pending" }));
      scene.expect(button).toBeDisabled();
      scene.expect(alert).toBeAbsent();
      scene.props((props) => ({ ...props, switchStatus: "failed" }));
      scene.expect(button).toBeDisabled(false);
      scene.expect(alert).toExist();
      scene.click(button).emitted(requested);
    }),
);
