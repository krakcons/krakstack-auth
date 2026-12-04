import { Array, Option, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { parseRoleList } from "../../roles.js";
import type {
  FullAuthOrganization,
  AuthInvitation,
} from "../../auth/schema.js";
import { decodeOrganizationMetadata } from "../../schema.js";
import {
  OrganizationAction,
  OrganizationActionResult,
  RunOrganizationAction,
} from "./actions.js";
import {
  OrganizationContactGroup,
  OrganizationProfileImageField,
  OrganizationProfileImageFile,
  OrganizationProfileImageDraft,
  OrganizationSummarySchema,
  OrganizationProfileInput,
  OrganizationSwitcherDialogSchema,
  OrganizationSwitcherPropsSchema,
  type OrganizationSwitcherProps,
} from "./schema.js";

const Dialog = Schema.NullOr(OrganizationSwitcherDialogSchema);
const Model = Schema.Struct({
  dialog: Dialog,
  menuOpen: Schema.Boolean,
  deleting: Schema.Boolean,
  pending: Schema.Boolean,
  result: Schema.optional(OrganizationActionResult),
  invalidName: Schema.optionalKey(Schema.Boolean),
  invalidSlug: Schema.optionalKey(Schema.Boolean),
  invalidContacts: Schema.optionalKey(Schema.Boolean),
  editingLocale: Schema.optional(Schema.Literals(["en", "fr"])),
  invitationNow: Schema.optionalKey(Schema.Number),
  inviting: Schema.optionalKey(Schema.Boolean),
  editingMember: Schema.optional(
    Schema.Struct({
      organizationId: Schema.String,
      memberId: Schema.String,
    }).annotate({ identifier: "OrganizationMemberRoleEditorTarget" }),
  ),
  invalidRoles: Schema.optionalKey(Schema.Boolean),
  confirmingSsoRemoval: Schema.optional(Schema.String),
  ssoSaveVersion: Schema.optionalKey(Schema.Number),
  profileImages: Schema.optional(OrganizationProfileImageDraft),
  contacts: Schema.optional(
    Schema.Record(
      OrganizationContactGroup,
      Schema.optionalKey(Schema.Array(Schema.Number)),
    ).annotate({ identifier: "OrganizationProfileContactRows" }),
  ),
}).annotate({
  identifier: "OrganizationSwitcherModel",
});
export const OrganizationSwitcherMessage = UiSchema.TaggedEnum({
  DialogRequested: { dialog: Dialog },
  DataChanged: {},
  MenuRequested: { open: Schema.Boolean },
  DeletionRequested: { open: Schema.Boolean },
  InvalidProfile: { field: Schema.Literals(["name", "slug", "contacts"]) },
  EditingLocaleChanged: { locale: Schema.Literals(["en", "fr"]) },
  InvitationClockAdvanced: { now: Schema.Number },
  InviteFormRequested: { open: Schema.Boolean },
  MemberRoleEditorRequested: {
    organizationId: Schema.String,
    memberId: Schema.optional(Schema.String),
  },
  InvalidRoles: {},
  SsoRemovalRequested: { organizationId: Schema.optional(Schema.String) },
  ProfileImageChanged: {
    field: OrganizationProfileImageField,
    file: Schema.NullOr(OrganizationProfileImageFile),
  },
  ContactRowChanged: {
    group: OrganizationContactGroup,
    row: Schema.Number,
    existing: Schema.Array(Schema.Number),
    remove: Schema.Boolean,
  },
  ActionRequested: {
    baseUrl: Schema.optional(Schema.String),
    action: OrganizationAction,
  },
  ActionFinished: { result: OrganizationActionResult },
}).annotate({ identifier: "OrganizationSwitcherMessage" });
export const OrganizationSwitcherEvent = UiSchema.TaggedEnum({
  DialogChanged: { dialog: Dialog },
  Changed: { organization: Schema.NullOr(OrganizationSummarySchema) },
  Created: { organization: OrganizationSummarySchema },
}).annotate({ identifier: "OrganizationSwitcherEvent" });

export const organizationSwitcherOptions = {
  name: "OrganizationSwitcher",
  props: OrganizationSwitcherPropsSchema,
  model: Model,
  message: OrganizationSwitcherMessage,
  events: OrganizationSwitcherEvent,
  restore: false,
} as const;

export const currentDialog = (
  props: OrganizationSwitcherProps,
  model: Model,
) => (props.dialog === undefined ? model.dialog : props.dialog);

type Model = typeof Model.Type;
type Msg = typeof OrganizationSwitcherMessage.Type;
type Event = typeof OrganizationSwitcherEvent.Type;
const update: (
  context: Component.Update<Model, Msg, Event, OrganizationSwitcherProps>,
  message: Msg,
) => Model | Component.Step<Model, Msg, Event, RunOrganizationAction> =
  Component.define(organizationSwitcherOptions).update({
    DataChanged: ($) => $.model,
    InvitationClockAdvanced: ($, { now }) => $.evolve({ invitationNow: now }),
    InviteFormRequested: ($, { open }) =>
      $.model.pending
        ? $.model
        : $.evolve({ inviting: open, result: undefined }),
    EditingLocaleChanged: ($, { locale }) =>
      $.model.pending ? $.model : $.evolve({ editingLocale: locale }),
    MenuRequested: ($, { open }) => $.evolve({ menuOpen: open }),
    DialogRequested: ($, { dialog }) => {
      if (currentDialog($.props, $.model) === dialog) return $.model;
      const step = $.evolve({
        result: undefined,
        invalidName: false,
        invalidSlug: false,
        invalidContacts: false,
        editingMember: undefined,
        invalidRoles: false,
        inviting: false,
        confirmingSsoRemoval: undefined,
        profileImages: undefined,
        contacts: undefined,
      });
      return (
        $.props.dialog === undefined ? step.evolve({ dialog }) : step
      ).emit(OrganizationSwitcherEvent.DialogChanged({ dialog }));
    },
    DeletionRequested: ($, { open }) =>
      $.model.pending
        ? $.model
        : $.evolve({ deleting: open, result: undefined }),
    InvalidProfile: ($, { field }) =>
      $.evolve({
        editingLocale: field === "name" ? "en" : $.model.editingLocale,
        invalidName: field === "name",
        invalidSlug: field === "slug",
        invalidContacts: field === "contacts",
        result: undefined,
      }),
    MemberRoleEditorRequested: ($, { organizationId, memberId }) =>
      $.model.pending
        ? $.model
        : $.evolve({
            editingMember:
              memberId === undefined ? undefined : { organizationId, memberId },
            invalidRoles: false,
            result: undefined,
          }),
    InvalidRoles: ($) => $.evolve({ invalidRoles: true, result: undefined }),
    SsoRemovalRequested: ($, { organizationId }) =>
      $.model.pending
        ? $.model
        : $.evolve({
            confirmingSsoRemoval: organizationId,
            result: undefined,
          }),
    ProfileImageChanged: ($, { field, file }) =>
      $.model.pending
        ? $.model
        : $.evolve({
            profileImages: { ...$.model.profileImages, [field]: file },
            result: undefined,
          }),
    ContactRowChanged: ($, { group, row, existing, remove }) =>
      $.model.pending
        ? $.model
        : $.evolve({
            contacts: {
              ...$.model.contacts,
              [group]: remove
                ? existing.filter((value) => value !== row)
                : [...existing, row],
            },
          }),
    ActionRequested: ($, args) =>
      $.model.pending
        ? $.model
        : $.evolve({
            pending: true,
            result: undefined,
            invalidName: false,
            invalidSlug: false,
            invalidContacts: false,
            invalidRoles: false,
          }).run(
            RunOrganizationAction.make(args).pipe(
              Command.map((result) =>
                OrganizationSwitcherMessage.ActionFinished({ result }),
              ),
            ),
          ),
    ActionFinished: ($, { result }) => {
      const close =
        !result.issue && ["Create", "Leave", "Delete"].includes(result.kind);
      let step = $.evolve({
        pending: false,
        result,
      });
      if (!result.issue) {
        if (result.kind === "RemoveSso")
          step = step.evolve({ confirmingSsoRemoval: undefined });
        if (result.kind === "SaveSso")
          step = step.evolve({
            ssoSaveVersion: ($.model.ssoSaveVersion ?? 0) + 1,
          });
        if (result.kind === "UpdateMemberRoles")
          step = step.evolve({ editingMember: undefined });
        if (result.kind === "Invite") step = step.evolve({ inviting: false });
        if (result.kind === "Create" || result.kind === "Manage")
          step = step.evolve({ profileImages: undefined, contacts: undefined });
      }
      if (close) {
        step = step.evolve({ deleting: false });
        if ($.props.dialog === undefined) step = step.evolve({ dialog: null });
        if (currentDialog($.props, $.model) !== null)
          step = step.emit(
            OrganizationSwitcherEvent.DialogChanged({ dialog: null }),
          );
      }
      if (!result.issue) {
        if (result.organization) {
          if (result.kind === "Create")
            step = step.emit(
              OrganizationSwitcherEvent.Created({
                organization: result.organization,
              }),
            );
          step = step.emit(
            OrganizationSwitcherEvent.Changed({
              organization: result.organization,
            }),
          );
        } else if (result.kind === "Leave" || result.kind === "Delete") {
          step = step.emit(
            OrganizationSwitcherEvent.Changed({ organization: null }),
          );
        }
      }
      return step;
    },
  });

export const organizationSwitcherBehaviours = {
  init: ({ props }: { props: OrganizationSwitcherProps }): Model => ({
    dialog: props.defaultDialog ?? null,
    menuOpen: false,
    deleting: false,
    pending: false,
  }),
  update,
};

export const organizationCapabilities = (
  active: FullAuthOrganization | null,
  userId: string | undefined,
  impersonated: boolean,
  features?: OrganizationSwitcherProps["features"],
) => {
  const roles = parseRoleList(
    active?.members.find((member) => member.userId === userId)?.role,
  );
  const canUpdate = roles.includes("owner") || roles.includes("admin");
  return {
    canUpdate,
    canManageApiKeys: roles.includes("owner"),
    canManageSecurity: canUpdate && !impersonated,
    canSwitch: features?.organizationSwitching ?? true,
    canCreate: features?.organizationCreation ?? true,
    canViewInvitations: features?.userInvitations ?? true,
  };
};

export const visibleOrganizations = <T extends { id: string }>(
  organizations: readonly T[],
  allowedIds?: readonly string[],
) =>
  Array.dedupeWith(
    organizations.filter(({ id }) => !allowedIds || allowedIds.includes(id)),
    (left, right) => left.id === right.id,
  );

export const pendingInvitations = (invitations: readonly AuthInvitation[]) =>
  invitations.filter(({ status }) => status === "pending");

export const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const JsonRecord = Schema.Record(Schema.String, Schema.Json).annotate({
  identifier: "OrganizationSwitcherMetadata",
});
const ProfileMetadata = Schema.Union([
  JsonRecord,
  Schema.fromJsonString(JsonRecord),
]);
export const profileAction = (
  input: typeof OrganizationProfileInput.Type,
  locale: "en" | "fr",
  organization?: typeof OrganizationSummarySchema.Type,
  images?: typeof OrganizationProfileImageDraft.Type,
) => {
  const names = { en: input.enName.trim(), fr: input.frName.trim() };
  const name = names[locale] || names[locale === "en" ? "fr" : "en"];
  if (!name)
    return OrganizationSwitcherMessage.InvalidProfile({ field: "name" });
  const slug = (input.slug.trim() || slugify(name)).toLowerCase();
  if (!slug)
    return OrganizationSwitcherMessage.InvalidProfile({ field: "slug" });
  const existing = Option.getOrElse(
    Schema.decodeUnknownOption(ProfileMetadata)(organization?.metadata),
    () => ({}),
  );
  const { translations, ...existingContacts } = decodeOrganizationMetadata(
    organization?.metadata,
  );
  const { emails, phones, websites, socials, addresses } = input;
  const localized = <
    T extends { translations: ReadonlyArray<{ locale: string }> },
  >(
    values: ReadonlyArray<T> | undefined,
    language: string,
  ) =>
    values?.find(({ translations }) =>
      translations.some(({ locale }) => locale === language),
    ) ?? values?.[0];
  const localizedLocation = (language: string) => {
    const address = localized(
      addresses ?? existingContacts.addresses,
      language,
    );
    return address
      ? [
          address.streetAddress,
          [address.locality, address.region, address.postalCode]
            .filter(Boolean)
            .join(" "),
          address.country,
        ]
          .filter(Boolean)
          .join(", ")
      : undefined;
  };
  const metadata = Schema.decodeSync(JsonRecord)({
    ...existing,
    ...(emails === undefined ? {} : { emails }),
    ...(phones === undefined ? {} : { phones }),
    ...(websites === undefined ? {} : { websites }),
    ...(socials === undefined ? {} : { socials }),
    ...(addresses === undefined ? {} : { addresses }),
    translations: (["en", "fr"] as const).flatMap((language) =>
      names[language]
        ? [
            {
              ...translations.find(
                (translation) => translation.locale === language,
              ),
              locale: language,
              name: names[language],
              ...(emails === undefined
                ? {}
                : { contactEmail: localized(emails, language)?.email ?? null }),
              ...(addresses === undefined || !localizedLocation(language)
                ? {}
                : { location: localizedLocation(language) }),
            },
          ]
        : [],
    ),
  });
  return organization
    ? OrganizationAction.Manage({
        organizationId: organization.id,
        name,
        slug,
        metadata,
        ...(images === undefined ? {} : { images }),
      })
    : OrganizationAction.Create({
        name,
        slug,
        metadata,
        ...(images === undefined ? {} : { images }),
      });
};
