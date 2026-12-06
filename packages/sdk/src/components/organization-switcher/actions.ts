import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { authHttpClient } from "../auth-client-api.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import { requestOrganizationDeletion } from "../organization-deletion-request.js";
import {
  GetActiveAuthOrganization,
  GetAuthInvitations,
  GetAuthOrganizations,
  GetAuthSession,
} from "../auth-provider/index.js";
import { OrganizationSummarySchema } from "./schema.js";
import {
  ListOrganizationMembers,
  ListSentOrganizationInvitations,
} from "./queries.js";

const id = Schema.String;
export const OrganizationAction = UiSchema.TaggedEnum({
  Switch: { organization: OrganizationSummarySchema },
  Copy: { organizationId: id },
  Accept: { invitationId: id, restoreOrganizationId: Schema.optional(id) },
  Reject: { invitationId: id },
  Cancel: { invitationId: id, organizationId: Schema.optional(id) },
  RemoveMember: { organizationId: id, memberId: id },
  Leave: { organizationId: id },
  Delete: { organizationId: id },
}).annotate({ identifier: "OrganizationSwitcherAction" });

export const OrganizationActionResult = Schema.Struct({
  kind: Schema.Literals([
    "Switch",
    "Copy",
    "Accept",
    "Reject",
    "Cancel",
    "RemoveMember",
    "Leave",
    "Delete",
  ]),
  issue: Schema.optional(Schema.Literal("failed")),
  organization: Schema.optional(OrganizationSummarySchema),
}).annotate({ identifier: "OrganizationSwitcherActionResult" });

export class RunOrganizationAction extends Command.Service<RunOrganizationAction>()(
  "auth/RunOrganizationSwitcherAction",
  {
    args: {
      baseUrl: Schema.optional(Schema.String),
      action: OrganizationAction,
    },
    success: OrganizationActionResult,
  },
) {
  static live = this.toLayer(({ baseUrl, action }) =>
    Effect.gen(function* () {
      if (action._tag === "Copy") {
        yield* Effect.tryPromise({
          try: () => navigator.clipboard.writeText(action.organizationId),
          catch: () => undefined,
        });
        return { kind: action._tag };
      }
      const { auth } = yield* authHttpClient(baseUrl);
      let organization: typeof OrganizationSummarySchema.Type | undefined;
      switch (action._tag) {
        case "Switch": {
          const updated = yield* auth.organizationSetActive({
            payload: { organizationId: action.organization.id },
          });
          if (updated) organization = action.organization;
          break;
        }
        case "Accept":
          yield* auth.organizationAcceptInvitation({
            payload: { invitationId: action.invitationId },
          });
          if (action.restoreOrganizationId) {
            const restored = yield* auth
              .organizationSetActive({
                payload: { organizationId: action.restoreOrganizationId },
              })
              .pipe(Effect.option);
            if (restored._tag === "Some" && restored.value)
              organization = restored.value;
          }
          break;
        case "Reject":
          yield* auth.organizationRejectInvitation({
            payload: { invitationId: action.invitationId },
          });
          break;
        case "Cancel":
          yield* auth.organizationCancelInvitation({
            payload: { invitationId: action.invitationId },
          });
          break;
        case "Leave":
          yield* auth.organizationLeave({
            payload: { organizationId: action.organizationId },
          });
          break;
        case "RemoveMember":
          yield* auth.organizationRemoveMember({
            payload: {
              organizationId: action.organizationId,
              memberIdOrEmail: action.memberId,
            },
          });
          break;
        case "Delete":
          yield* requestOrganizationDeletion(action.organizationId, baseUrl);
          break;
      }
      yield* Effect.all(
        [
          GetAuthSession.invalidate({ baseUrl }),
          GetAuthOrganizations.invalidate({ baseUrl }),
          GetActiveAuthOrganization.invalidate(),
          GetAuthInvitations.invalidate({ baseUrl }),
          ...(action._tag === "RemoveMember" ||
          action._tag === "Leave"
            ? [
                ListOrganizationMembers.invalidate({
                  baseUrl,
                  organizationId: action.organizationId,
                }),
              ]
            : []),
          ...(action._tag === "Cancel" &&
          action.organizationId !== undefined
            ? [
                ListSentOrganizationInvitations.invalidate({
                  baseUrl,
                  organizationId: action.organizationId,
                }),
              ]
            : []),
        ],
        { discard: true },
      );
      yield* Effect.sync(notifyAuthChange);
      return { kind: action._tag, organization };
    }).pipe(
      Effect.catch(() =>
        Effect.succeed({ kind: action._tag, issue: "failed" } as const),
      ),
    ),
  );
}
