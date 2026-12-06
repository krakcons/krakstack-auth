import { describe, expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { Component, View } from "effect/ui";
import { Story } from "effect/ui/testing";
import {
  adminOrganizationsBehaviours,
  adminOrganizationsMessages,
  adminOrganizationsOptions,
  canDeleteOrganization,
  ImpersonateOrganizationMember,
  organizationRequestKey,
  organizationSearch,
} from "./index.js";
import {
  AdminOrganizationsEvent,
  AdminOrganizationsFamilyKey,
  AdminOrganizationsMessage as Message,
} from "./schema.js";

const Table = Component.define(adminOrganizationsOptions).make({
  ...adminOrganizationsBehaviours,
  view: () => View.text(""),
});

describe("adminOrganizationsMessages", () => {
  it("provides component-owned English and French messages", () => {
    expect(adminOrganizationsMessages("en").organization_type_personal).toBe(
      "Personal",
    );
    expect(adminOrganizationsMessages("fr").organization_type_personal).toBe(
      "Personnelle",
    );
  });

  it("applies consumer overrides without requiring Paraglide messages", () => {
    expect(
      adminOrganizationsMessages("en", {
        organization_impersonate_member: "Act as member",
      }).organization_impersonate_member,
    ).toBe("Act as member");
  });
});

it.effect(
  "keeps route search controlled even when navigating back to the original query",
  () =>
    Effect.gen(function* () {
      const search = { page: 0, pageSize: 20 };
      const story = yield* Story.make(Table, { search });
      story.keepPending("organizations");
      const next = { ...search, page: 2 };
      story
        .send(Message.SearchChanged({ search: next }))
        .emitted(AdminOrganizationsEvent.SearchChanged({ search: next }));
      expect(organizationSearch(story.model, search)).toEqual(search);
      expect(organizationSearch(story.model, next)).toEqual(next);
      expect(organizationSearch(story.model, search)).toEqual(search);
      story.send(Message.Refreshed());
      expect(
        yield* Schema.decodeEffect(AdminOrganizationsFamilyKey)(
          organizationRequestKey(story.model, {
            search,
            projectId: "project-1",
            reloadKey: 5,
          }),
        ),
      ).toMatchObject({
        query: { ...search, projectId: "project-1" },
        refreshKey: 1,
        reloadKey: 5,
      });
      story.keepPending("organizations").send(
        Message.EditRequested({
          organization: {
            id: "org",
            name: "Studio",
            slug: "studio",
            createdAt: new Date(0),
          },
        }),
      );
      story.send(Message.EditSaved()).keepPending("organizations");
      expect(story.model.refreshKey).toBe(2);
      expect(story.model.editing).toBeUndefined();
    }).pipe(Effect.scoped),
);

it("never offers deletion for a personal organization or with rollout disabled", () => {
  const row = {
    id: "org",
    name: "Studio",
    slug: "studio",
    createdAt: new Date(0),
  };
  expect(canDeleteOrganization({ ...row, userId: "owner" }, true)).toBe(false);
  expect(canDeleteOrganization(row, false)).toBe(false);
  expect(canDeleteOrganization(row, true)).toBe(true);
});

it.effect(
  "requires an actor to impersonate as an organization and blocks concurrent impersonation",
  () =>
    Effect.gen(function* () {
      const args = {
        action: "impersonate-as-organization",
        organizationId: "studio",
        memberId: "member",
      } as const;
      const missingActor = yield* Story.make(Table, {});
      missingActor.keepPending("organizations");
      missingActor.send(Message.MemberActionRequested(args));
      expect(missingActor.model.impersonationPending).toBe(false);

      const story = yield* Story.make(Table, { actorUserId: "actor" });
      story.keepPending("organizations");
      story.send(Message.MemberActionRequested(args)).expectExact(
        ImpersonateOrganizationMember.make({
          ...args,
          actorUserId: "actor",
          baseUrl: undefined,
        }),
      );
      story.keepPending(ImpersonateOrganizationMember);
      story.send(
        Message.MemberActionRequested({ ...args, action: "impersonate" }),
      );
      story.resolve(
        ImpersonateOrganizationMember,
        Message.ImpersonationFinished({
          action: args.action,
          success: false,
        }),
      );
      expect(story.model.impersonationPending).toBe(false);
      expect(story.model.impersonationErrors).toEqual([args.action]);
    }).pipe(Effect.scoped),
);
