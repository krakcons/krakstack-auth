import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { Component } from "effect/ui";
import { HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
import { ListOrganizationProjects } from "../organization-switcher/queries.js";
import { GetUserButtonProjects } from "../user-button/index.js";
import { AssociatedProjectsNotice } from "./html.js";
import type { AssociatedProjectsNoticeProps } from "./schema.js";

it.effect(
  "loads only the selected project scope and drops results on scope change",
  () =>
    Effect.gen(function* () {
      const requests: string[] = [];
      const projects = (name: string) => [
        { id: "first", name },
        { id: "second", name: `${name} details` },
      ];
      const notice = AssociatedProjectsNotice.pipe(
        Component.provide([
          GetUserButtonProjects.toLayer(({ userId }) =>
            Effect.sync(() => {
              requests.push(`account:${userId}`);
              return projects("Personal project");
            }),
          ),
          ListOrganizationProjects.toLayer(({ organizationId }) =>
            Effect.sync(() => {
              requests.push(`organization:${organizationId}`);
              return projects("Team project");
            }),
          ),
        ]),
      );
      const props: AssociatedProjectsNoticeProps = {
        target: { kind: "account", userId: "user-1" },
        expanded: true,
        summary: "Used by {count} projects.",
        viewLabel: "View",
      };
      const play = yield* HtmlPlay.make(notice, props);
      yield* play.expect(Locator.text("Personal project")).toExist();
      expect(requests).toEqual(["account:user-1"]);

      play.root.setProps({
        ...props,
        target: { kind: "organization", organizationId: "team-1" },
      });
      yield* play.expect(Locator.text("Team project")).toExist();
      yield* play.expect(Locator.text("Personal project")).toBeAbsent();
      expect(requests).toEqual(["account:user-1", "organization:team-1"]);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
