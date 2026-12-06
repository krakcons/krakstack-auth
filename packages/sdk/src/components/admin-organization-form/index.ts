import { Effect, Redacted, Schema } from "effect";
import { Command, Component, Query, UiSchema } from "effect/ui";
import { AdminCreateOrganizationPayload, AdminOrganization } from "../../admin/schema.js";
import { authHttpClient } from "../auth-client-api.js";
import { assetPath, assetUrl } from "../utils.js";
import {
  AdminOrganizationFormPropsSchema,
  OrganizationFormInputs,
  OrganizationFormModel,
  OrganizationLogoFile,
  type AdminOrganizationFormMessages,
  type AdminOrganizationFormProps,
} from "./schema.js";

const defaultMessages = {
  en: {
    admin_organization_edit_description: "Update {name}'s canonical organization details.",
    field_name: "Name",
    form_submit: "Save",
    organization_create_description:
      "Create an organization that can be used for authentication membership.",
    organization_create_error: "Unable to create organization.",
    organization_create_title: "Create organization",
    organization_edit_title: "Edit organization",
    organization_field_logo_url: "Logo",
    organization_parent: "Parent organization",
    organization_parent_description:
      "Optionally group this organization under another organization.",
    organization_parent_empty: "No organizations found.",
    organization_parent_none: "No parent organization",
    organization_parent_search: "Search organizations...",
    organization_slug: "Slug",
    organization_slug_description: "Leave blank to generate one from the name.",
    organization_update_error: "Unable to update organization.",
    close: "Close",
    removeLogo: "Remove logo",
    invalidName: "Enter an organization name.",
    invalidSlug: "Enter a slug containing letters or numbers.",
  },
  fr: {
    admin_organization_edit_description:
      "Mettez à jour les détails canoniques de l'organisation {name}.",
    field_name: "Nom",
    form_submit: "Enregistrer",
    organization_create_description:
      "Créez une organisation utilisable pour les adhésions d'authentification.",
    organization_create_error: "Impossible de créer l'organisation.",
    organization_create_title: "Créer une organisation",
    organization_edit_title: "Modifier l'organisation",
    organization_field_logo_url: "Logo",
    organization_parent: "Organisation parente",
    organization_parent_description:
      "Regroupez facultativement cette organisation sous une autre organisation.",
    organization_parent_empty: "Aucune organisation trouvée.",
    organization_parent_none: "Aucune organisation parente",
    organization_parent_search: "Rechercher des organisations...",
    organization_slug: "Slug",
    organization_slug_description: "Laissez vide pour en générer un à partir du nom.",
    organization_update_error: "Impossible de mettre à jour l'organisation.",
    close: "Fermer",
    removeLogo: "Retirer le logo",
    invalidName: "Saisissez un nom d'organisation.",
    invalidSlug: "Saisissez un slug contenant des lettres ou des chiffres.",
  },
} satisfies Record<"en" | "fr", AdminOrganizationFormMessages>;

export const organizationFormCopy = (
  { organization, locale, messages }: AdminOrganizationFormProps,
  fallbackLocale?: string,
) => {
  const language = (locale ?? fallbackLocale)?.trim().toLowerCase().split("-")[0];
  const m = { ...defaultMessages[language === "fr" ? "fr" : "en"], ...messages };
  return {
    ...m,
    title: organization ? m.organization_edit_title : m.organization_create_title,
    description: organization
      ? m.admin_organization_edit_description.replace("{name}", () => organization.name)
      : m.organization_create_description,
    saveError: organization ? m.organization_update_error : m.organization_create_error,
  };
};

export const noParentOrganization = "__none__";
export const organizationParentPage = { page: 0, pageSize: 100 };

export const organizationParentOptions = (
  organizations: ReadonlyArray<AdminOrganization>,
  organization: AdminOrganization | undefined,
  noneLabel: string,
) => [
  { label: noneLabel, value: noParentOrganization },
  ...organizations
    .filter(
      (candidate) => candidate.id !== organization?.id && !candidate.userId && !candidate.parentId,
    )
    .map((candidate) => ({ label: candidate.name, value: candidate.id })),
];

export const organizationFormDefaults = ({
  organization,
  baseUrl,
}: AdminOrganizationFormProps) => ({
  name: organization?.name ?? "",
  slug: organization?.slug ?? "",
  logo: assetUrl(organization?.logo, baseUrl),
  parentId: organization?.parentId ?? noParentOrganization,
});

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const normalize = (input: Pick<OrganizationFormInputs, "name" | "slug">) => ({
  name: input.name.trim(),
  slug: slugify(input.slug || input.name),
});

export const organizationFormIssue = (input: Pick<OrganizationFormInputs, "name" | "slug">) => {
  const { name, slug } = normalize(input);
  if (!Schema.is(AdminCreateOrganizationPayload.fields.name)(name)) return "invalidName";
  if (!Schema.is(AdminCreateOrganizationPayload.fields.slug)(slug)) return "invalidSlug";
};

export const saveOrganization = Effect.fn("auth/saveOrganization")(function* (
  baseUrl: string | undefined,
  organizationId: string | undefined,
  input: OrganizationFormInputs,
) {
  const parentId = input.parentId === noParentOrganization ? undefined : input.parentId;
  let logo = assetPath(typeof input.logo === "string" ? input.logo : undefined);
  const details = yield* Schema.decodeEffect(AdminCreateOrganizationPayload)(normalize(input));
  const http = yield* authHttpClient(baseUrl);
  if (Schema.is(Schema.File)(input.logo)) {
    const body = new FormData();
    body.append("file", input.logo);
    const uploaded = yield* http.authExtra.uploadUserImage({ payload: body });
    logo = assetPath(uploaded.url);
  }
  const payload =
    logo !== null
      ? { ...details, logo }
      : organizationId && input.logo === null
        ? { ...details, logo: "" }
        : details;
  return organizationId
    ? yield* http.admin.updateOrganization({
        params: { id: organizationId },
        payload: { ...payload, parentId: parentId ?? null },
      })
    : yield* http.admin.createOrganization({
        payload: parentId === undefined ? payload : { ...payload, parentId },
      });
});

const SubmitFields = Schema.Redacted(
  Schema.Struct({
    name: OrganizationFormInputs.fields.name,
    slug: OrganizationFormInputs.fields.slug,
  }),
  { disallowJsonEncode: true },
);
const SaveFields = Schema.Redacted(OrganizationFormInputs, {
  disallowJsonEncode: true,
});

export const AdminOrganizationFormMessage = UiSchema.TaggedEnum({
  Close: {},
  ParentOpened: {},
  ParentClosed: {},
  ParentSearched: { value: Schema.String },
  ParentPicked: { value: Schema.String },
  LogoChanged: { file: Schema.optional(OrganizationLogoFile) },
  LogoRemoved: {},
  Submitted: { fields: SubmitFields },
  Saved: { organization: AdminOrganization },
  SaveFailed: {},
}).annotate({ identifier: "AdminOrganizationFormMessage" });

export const organizationFormSubmission = (fields: {
  name?: string | undefined;
  slug?: string | undefined;
}) =>
  AdminOrganizationFormMessage.Submitted({
    fields: Redacted.make({ name: fields.name ?? "", slug: fields.slug ?? "" }),
  });

const FormEvent = UiSchema.TaggedEnum({
  Closed: {},
  Saved: { organization: AdminOrganization },
}).annotate({ identifier: "AdminOrganizationFormEvent" });

export class ListOrganizationParents extends Query.Service<ListOrganizationParents>()(
  "auth/ListOrganizationParents",
  {
    args: { baseUrl: AdminOrganizationFormPropsSchema.fields.baseUrl },
    success: Schema.Array(AdminOrganization),
    error: Schema.Literal("ParentsUnavailable"),
    persist: false,
    staleTime: 0,
  },
) {
  static live = ListOrganizationParents.toLayer(({ baseUrl }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((http) => http.admin.listOrganizations({ query: organizationParentPage })),
      Effect.map(({ data }) => data),
      Effect.mapError(() => "ParentsUnavailable" as const),
    ),
  );
}

export class SaveAdminOrganization extends Command.Service<SaveAdminOrganization>()(
  "auth/SaveAdminOrganization",
  {
    args: {
      baseUrl: AdminOrganizationFormPropsSchema.fields.baseUrl,
      organizationId: Schema.optional(Schema.String),
      fields: SaveFields,
    },
    success: AdminOrganizationFormMessage,
  },
) {
  static live = SaveAdminOrganization.toLayer(({ baseUrl, organizationId, fields }) =>
    saveOrganization(baseUrl, organizationId, Redacted.value(fields)).pipe(
      Effect.map((organization) => AdminOrganizationFormMessage.Saved({ organization })),
      Effect.catch(() => Effect.succeed(AdminOrganizationFormMessage.SaveFailed())),
    ),
  );
}

export const adminOrganizationFormOptions = {
  name: "AdminOrganizationForm",
  props: AdminOrganizationFormPropsSchema,
  model: OrganizationFormModel,
  message: AdminOrganizationFormMessage,
  events: FormEvent,
  queries: {
    parents: {
      query: ListOrganizationParents,
      args: ({ props }: { props: AdminOrganizationFormProps }) => ({ baseUrl: props.baseUrl }),
      dropPrevious: true,
      restore: false,
    },
  },
  restore: false,
} as const;

export const adminOrganizationFormLayers = [
  ListOrganizationParents.live,
  SaveAdminOrganization.live,
] as const;

type Model = typeof OrganizationFormModel.Type;
type Message = typeof AdminOrganizationFormMessage.Type;
type Event = typeof FormEvent.Type;

const update: (
  context: Component.Update<Model, Message, Event, AdminOrganizationFormProps, {
    parents: Component.QueryOne<typeof ListOrganizationParents>;
  }>,
  message: Message,
) => Model | Component.Step<Model, Message, Event, SaveAdminOrganization> = Component.define(
  adminOrganizationFormOptions,
).update({
  Close: ($) => $.set($.model).emit(FormEvent.Closed()),
  ParentOpened: ($) => $.evolve({ parentOpen: true }),
  ParentClosed: ($) => $.evolve({ parentOpen: false, parentSearch: "" }),
  ParentSearched: ($, { value }) => $.evolve({ parentSearch: value }),
  ParentPicked: ($, { value }) =>
    $.evolve({ parentId: value, parentOpen: false, parentSearch: "" }),
  LogoChanged: ($, { file }) =>
    $.evolve({ logoFile: file, logoRemoved: file ? false : $.model.logoRemoved }),
  LogoRemoved: ($) =>
    $.evolve({
      logoFile: undefined,
      logoRemoved: true,
      logoInputKey: $.model.logoInputKey + 1,
    }),
  Submitted: ($, { fields }) => {
    if ($.model.pending) return $.model;
    const input = Redacted.value(fields);
    const issue = organizationFormIssue(input);
    if (issue) return $.evolve({ issue });
    return $.evolve({ pending: true, issue: undefined }).run(
      SaveAdminOrganization.make({
        baseUrl: $.props.baseUrl,
        organizationId: $.props.organization?.id,
        fields: Redacted.make({
          ...input,
          parentId: $.model.parentId,
          logo: $.model.logoFile
            ? Redacted.value($.model.logoFile)
            : $.model.logoRemoved
              ? null
              : organizationFormDefaults($.props).logo,
        }),
      }),
    );
  },
  Saved: ($, { organization }) =>
    $.evolve({ pending: false }).emit(FormEvent.Saved({ organization })),
  SaveFailed: ($) => $.evolve({ pending: false, issue: "saveFailed" }),
});

export const adminOrganizationFormBehaviours = {
  init: ({ props }: { props: AdminOrganizationFormProps }): Model => ({
    parentId: organizationFormDefaults(props).parentId,
    parentOpen: false,
    parentSearch: "",
    logoRemoved: false,
    logoInputKey: 0,
    pending: false,
  }),
  update,
};
