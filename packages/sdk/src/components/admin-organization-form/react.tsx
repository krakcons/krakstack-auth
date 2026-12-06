import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { useId } from "react";

import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { FileInput } from "@krak-stack/registry/file-input";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { VirtualizedCombobox } from "@krak-stack/registry/virtualized-combobox";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AdminOrganization } from "../../admin/schema.js";
import { useAuthUIStyles } from "../appearance.js";
import { useAuth } from "../auth-provider/react.js";
import {
  AdminOrganizationFormMessage as Message,
  adminOrganizationFormBehaviours,
  adminOrganizationFormLayers,
  adminOrganizationFormOptions,
  noParentOrganization,
  organizationFormCopy,
  organizationFormDefaults,
  organizationFormSubmission,
  organizationParentOptions,
} from "./index.js";
import type { AdminOrganizationFormProps } from "./schema.js";
import { organizationFormClasses as classes } from "./classes.js";

const OrganizationFormModel = React.component(adminOrganizationFormOptions)
  .make(adminOrganizationFormBehaviours)
  .pipe(Component.provide(adminOrganizationFormLayers));

const isText = Schema.is(Schema.String);

export function AdminOrganizationForm({
  onClose,
  onSaved,
  ...props
}: AdminOrganizationFormProps & {
  onClose: () => void;
  onSaved: (organization: AdminOrganization) => void;
}) {
  const auth = useAuth();
  const locale = useKrakstackLocale(props.locale ?? auth?.locale);
  const m = organizationFormCopy(props, locale);
  const baseUrl = props.baseUrl ?? auth?.baseUrl;
  const id = useId();
  const appearance = useAuthUIStyles();
  const modelProps = { ...props, baseUrl };
  const { model, queries, send } = React.useView(OrganizationFormModel, modelProps, {
    onEmit: (event) => {
      if (event._tag === "Saved") onSaved(event.organization);
      onClose();
    },
  });
  const organizations = AsyncResult.getOrElse(queries?.parents ?? AsyncResult.initial(), () => []);
  const defaults = organizationFormDefaults(modelProps);
  const { issue, pending } = model;
  const logo = model.logoRemoved ? undefined : (defaults.logo ?? undefined);
  const file = model.logoFile && Redacted.value(model.logoFile);
  const items = organizationParentOptions(
    organizations,
    props.organization,
    m.organization_parent_none,
  );

  return (
    <form
      className={classes.form}
      noValidate
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const data = new FormData(event.currentTarget);
        const name = data.get("name");
        const slug = data.get("slug");
        send(
          organizationFormSubmission({
            name: isText(name) ? name : undefined,
            slug: isText(slug) ? slug : undefined,
          }),
        );
      }}
    >
      <Field data-invalid={issue === "invalidName"}>
        <FieldLabel htmlFor={`${id}-name`}>{m.field_name}</FieldLabel>
        <Input
          id={`${id}-name`}
          name="name"
          defaultValue={defaults.name}
          required
          disabled={pending}
          aria-invalid={issue === "invalidName"}
          aria-describedby={
            issue === "invalidName" ? `${id}-name-error` : undefined
          }
        />
        {issue === "invalidName" && (
          <FieldError id={`${id}-name-error`}>{m.invalidName}</FieldError>
        )}
      </Field>
      <Field data-invalid={issue === "invalidSlug"}>
        <FieldLabel htmlFor={`${id}-slug`}>{m.organization_slug}</FieldLabel>
        <Input
          id={`${id}-slug`}
          name="slug"
          defaultValue={defaults.slug}
          disabled={pending}
          aria-invalid={issue === "invalidSlug"}
          aria-describedby={`${id}-slug-description${issue === "invalidSlug" ? ` ${id}-slug-error` : ""}`}
        />
        <FieldDescription id={`${id}-slug-description`}>
          {m.organization_slug_description}
        </FieldDescription>
        {issue === "invalidSlug" && (
          <FieldError id={`${id}-slug-error`}>{m.invalidSlug}</FieldError>
        )}
      </Field>
      <fieldset disabled={pending} className="contents">
        <Field>
          <FieldLabel htmlFor={`${id}-logo`}>
            {m.organization_field_logo_url}
          </FieldLabel>
          <FileInput
            accept="image/*"
            key={model.logoInputKey}
            canClear={!pending && Boolean(file || logo)}
            {...(file ? { file } : {})}
            id={`${id}-logo`}
            name="logo"
            image={{
              alt: m.organization_field_logo_url,
              height: 40,
              width: 140,
              ...(typeof logo === "string" ? { src: logo } : {}),
            }}
            locale={locale}
            onChange={(next) =>
              send(Message.LogoChanged({ file: Redacted.make(next) }))
            }
            onClear={() => send(Message.LogoRemoved())}
            title={file?.name ?? m.organization_field_logo_url}
          />
        </Field>
      </fieldset>
      <Field>
        <FieldLabel htmlFor={`${id}-parent`}>
          {m.organization_parent}
        </FieldLabel>
        <VirtualizedCombobox
          ariaLabel={m.organization_parent}
          contentClassName={appearance?.popup?.combobox}
          emptyLabel={m.organization_parent_empty}
          items={items}
          disabled={pending}
          locale={locale}
          onValueChange={(option) =>
            send(
              Message.ParentPicked({
                value: option?.value ?? noParentOrganization,
              }),
            )
          }
          placeholder={m.organization_parent_none}
          triggerId={`${id}-parent`}
          value={
            items.find((option) => option.value === model.parentId) ?? null
          }
        />
        <FieldDescription>{m.organization_parent_description}</FieldDescription>
      </Field>
      {issue === "saveFailed" && <FieldError>{m.saveError}</FieldError>}
      <Button type="submit" disabled={pending}>
        {m.form_submit}
      </Button>
    </form>
  );
}
