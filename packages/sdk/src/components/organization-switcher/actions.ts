import { Effect, Redacted, Schema } from "effect";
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
import {
  OrganizationMemberRoles,
  OrganizationProfileImageDraft,
  OrganizationSummarySchema,
} from "./schema.js";
import { ExtraUploadedAsset } from "../../extra/schema.js";
import { assetPath } from "../utils.js";
import {
  GetOrganizationSecurity,
  ListOrganizationMembers,
  ListSentOrganizationInvitations,
} from "./queries.js";
import { OrganizationSsoSettings } from "../../auth/schema.js";

const id = Schema.String;
export const OrganizationAction = UiSchema.TaggedEnum({
  Switch: { organization: OrganizationSummarySchema },
  Create: {
    name: Schema.NonEmptyString,
    slug: Schema.NonEmptyString,
    metadata: Schema.Record(Schema.String, Schema.Json),
    images: Schema.optionalKey(OrganizationProfileImageDraft),
  },
  Manage: {
    organizationId: id,
    name: Schema.NonEmptyString,
    slug: Schema.NonEmptyString,
    metadata: Schema.Record(Schema.String, Schema.Json),
    images: Schema.optionalKey(OrganizationProfileImageDraft),
  },
  Copy: { organizationId: id },
  Accept: { invitationId: id, restoreOrganizationId: Schema.optional(id) },
  Reject: { invitationId: id },
  Cancel: { invitationId: id, organizationId: Schema.optional(id) },
  Invite: { organizationId: id, email: Schema.NonEmptyString, role: id },
  RemoveMember: { organizationId: id, memberId: id },
  UpdateMemberRoles: {
    organizationId: id,
    memberId: id,
    roles: OrganizationMemberRoles,
  },
  Leave: { organizationId: id },
  Delete: { organizationId: id },
  SaveSso: {
    settings: Schema.Redacted(OrganizationSsoSettings, {
      disallowJsonEncode: true,
    }),
  },
  VerifySso: { organizationId: id },
  EnableSso: { organizationId: id, enabled: Schema.Boolean },
  RemoveSso: { organizationId: id },
}).annotate({ identifier: "OrganizationSwitcherAction" });

export const OrganizationActionResult = Schema.Struct({
  kind: Schema.Literals([
    "Switch",
    "Create",
    "Manage",
    "Copy",
    "Accept",
    "Reject",
    "Cancel",
    "Invite",
    "RemoveMember",
    "UpdateMemberRoles",
    "Leave",
    "Delete",
    "SaveSso",
    "VerifySso",
    "EnableSso",
    "RemoveSso",
  ]),
  issue: Schema.optional(
    Schema.Literals(["failed", "slugConflict", "imageUpload"]),
  ),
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
      const { auth, authExtra } = yield* authHttpClient(baseUrl);
      const uploadProfileImages = Effect.fn(function* (
        metadata: Readonly<Record<string, typeof Schema.Json.Type>>,
        images: typeof OrganizationProfileImageDraft.Type | undefined,
      ) {
        if (!images) return metadata;
        const translations = yield* Schema.decodeUnknownEffect(
          Schema.Array(Schema.Record(Schema.String, Schema.Json)),
        )(metadata.translations);
        const upload = (
          file: typeof OrganizationProfileImageDraft.Type.enLogo,
        ) =>
          file === null
            ? Effect.succeed(null)
            : !file
              ? Effect.succeed(undefined)
              : Effect.gen(function* () {
                  const payload = new FormData();
                  payload.append("file", Redacted.value(file));
                  const { url } = yield* authExtra
                    .uploadUserImage({ payload })
                    .pipe(
                      Effect.flatMap(
                        Schema.decodeUnknownEffect(ExtraUploadedAsset),
                      ),
                    );
                  return assetPath(url);
                });
        return {
          ...metadata,
          translations: yield* Effect.forEach(translations, (translation) =>
            Effect.gen(function* () {
              const language = translation.locale === "fr" ? "fr" : "en";
              const logo = yield* upload(images[`${language}Logo`]);
              const icon = yield* upload(images[`${language}Icon`]);
              return {
                ...translation,
                ...(logo === undefined ? {} : { logo }),
                ...(icon === undefined ? {} : { icon }),
              };
            }),
          ),
        };
      });
      let organization: typeof OrganizationSummarySchema.Type | undefined;
      switch (action._tag) {
        case "Switch": {
          const updated = yield* auth.organizationSetActive({
            payload: { organizationId: action.organization.id },
          });
          if (updated) organization = action.organization;
          break;
        }
        case "Create": {
          const { name, slug, metadata } = action;
          const uploaded = yield* uploadProfileImages(
            metadata,
            action.images,
          ).pipe(Effect.option);
          if (uploaded._tag === "None")
            return { kind: action._tag, issue: "imageUpload" } as const;
          const created = yield* auth.organizationCreate({
            payload: { name, slug, metadata: uploaded.value },
          });
          const activated = yield* auth
            .organizationSetActive({ payload: { organizationId: created.id } })
            .pipe(Effect.option);
          organization =
            activated._tag === "Some" && activated.value
              ? activated.value
              : created;
          break;
        }
        case "Manage": {
          const { organizationId, name, slug, metadata } = action;
          const uploaded = yield* uploadProfileImages(
            metadata,
            action.images,
          ).pipe(Effect.option);
          if (uploaded._tag === "None")
            return { kind: action._tag, issue: "imageUpload" } as const;
          yield* auth.organizationUpdate({
            payload: {
              organizationId,
              data: { name, slug, metadata: uploaded.value },
            },
          });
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
        case "Invite": {
          const { email, role, organizationId } = action;
          yield* auth.organizationInviteMember({
            payload: { email, role, organizationId },
          });
          break;
        }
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
        case "UpdateMemberRoles": {
          const { organizationId, memberId, roles } = action;
          yield* auth.organizationUpdateMemberRole({
            payload: { organizationId, memberId, role: roles },
          });
          break;
        }
        case "Delete":
          yield* requestOrganizationDeletion(action.organizationId, baseUrl);
          break;
        case "SaveSso": {
          const payload = Redacted.value(action.settings);
          yield* auth.saveOrganizationSso({ payload });
          yield* GetOrganizationSecurity.invalidate({
            baseUrl,
            organizationId: payload.organizationId,
          });
          return { kind: action._tag };
        }
        case "VerifySso":
          yield* auth.verifyOrganizationSso({
            payload: { organizationId: action.organizationId },
          });
          yield* GetOrganizationSecurity.invalidate({
            baseUrl,
            organizationId: action.organizationId,
          });
          return { kind: action._tag };
        case "EnableSso":
          yield* auth.setOrganizationSsoEnabled({
            payload: {
              organizationId: action.organizationId,
              enabled: action.enabled,
            },
          });
          yield* GetOrganizationSecurity.invalidate({
            baseUrl,
            organizationId: action.organizationId,
          });
          return { kind: action._tag };
        case "RemoveSso":
          yield* auth.deleteOrganizationSso({
            payload: { organizationId: action.organizationId },
          });
          yield* GetOrganizationSecurity.invalidate({
            baseUrl,
            organizationId: action.organizationId,
          });
          return { kind: action._tag };
      }
      yield* Effect.all(
        [
          GetAuthSession.invalidate({ baseUrl }),
          GetAuthOrganizations.invalidate({ baseUrl }),
          GetActiveAuthOrganization.invalidate(),
          GetAuthInvitations.invalidate({ baseUrl }),
          ...(action._tag === "UpdateMemberRoles" ||
          action._tag === "RemoveMember" ||
          action._tag === "Leave"
            ? [
                ListOrganizationMembers.invalidate({
                  baseUrl,
                  organizationId: action.organizationId,
                }),
              ]
            : []),
          ...((action._tag === "Invite" || action._tag === "Cancel") &&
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
      Effect.catch((error) =>
        Effect.succeed({
          kind: action._tag,
          issue:
            action._tag === "Create" && isSlugConflict(error)
              ? "slugConflict"
              : "failed",
        } as const),
      ),
    ),
  );
}

const Failure = Schema.Struct({
  code: Schema.optional(Schema.String),
  message: Schema.optional(Schema.String),
}).annotate({ identifier: "OrganizationSwitcherFailure" });

export const isSlugConflict = (cause: unknown) => {
  const decoded = Schema.decodeUnknownOption(Failure)(cause);
  return (
    decoded._tag === "Some" &&
    [decoded.value.code, decoded.value.message].some((value) =>
      value
        ?.toLowerCase()
        .replaceAll("_", " ")
        .includes("organization already exists"),
    )
  );
};
