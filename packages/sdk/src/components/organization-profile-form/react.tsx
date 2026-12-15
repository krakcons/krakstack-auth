import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component } from "effect/ui";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useId } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EditingLocaleSwitcher } from "@krak-stack/registry/editing-locale-switcher";
import { contactPhoneDraft } from "../contact-methods/phone.js";
import { ContactPhoneField } from "../contact-methods/phone.react.js";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { FileInput } from "@krak-stack/registry/file-input";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { SocialPlatform } from "../../schema.js";
import { useAuth, useStandaloneAuthQueries } from "../auth-provider/view.js";
import { contactMethodsClasses } from "../contact-methods/classes.js";
import {
  ContactMethodsGroup,
  ContactMethodsSection,
} from "../contact-methods/react.js";
import { profileImageSizeHint, profileImageSizes } from "../profile-image.js";
import { assetUrl } from "../utils.js";
import { organizationFormClasses as classes } from "./classes.js";
import {
  OrganizationFormMessage as Message,
  SaveOrganizationProfile,
  contactGroups,
  contactSpecs,
  formLocale,
  formMessages,
  languages,
  organizationFormBehaviours,
  organizationFormOptions,
  profileDefaults,
  profileEditScope,
  profileEditTarget,
  profileFieldName,
  profileInputChanged,
  profileIssue,
  profileOrganization,
  profileRows,
  profileSubmission,
  type ContactGroup,
} from "./index.js";
import type {
  OrganizationFormProps,
  OrganizationProfileFormProps,
  OrganizationProfileImageField,
  OrganizationSummary,
} from "./schema.js";

export type { OrganizationProfileFormProps } from "./schema.js";

export type OrganizationFormCallbacks = {
  onPendingChange?: (pending: boolean) => void;
  onSubmit?: (organization: OrganizationSummary) => void;
};

const FormModel = React.component(organizationFormOptions)
  .make(organizationFormBehaviours)
  .pipe(Component.provide(SaveOrganizationProfile.live));

const isText = Schema.is(Schema.String);
const isPlatform = Schema.is(SocialPlatform);
const decodeContact = Schema.decodeUnknownOption(
  Schema.Record(Schema.String, Schema.Unknown),
);

export const OrganizationForm = ({
  onSubmit,
  onPendingChange,
  ...props
}: OrganizationFormProps & OrganizationFormCallbacks) => {
  const auth = useAuth();
  const locale = formLocale(useKrakstackLocale(props.locale ?? auth?.locale));
  const baseUrl = props.baseUrl ?? auth?.baseUrl;
  return (
    <Form
      key={JSON.stringify([baseUrl, props.organization?.id])}
      {...props}
      baseUrl={baseUrl}
      locale={locale}
      onPendingChange={onPendingChange}
      onSubmit={onSubmit}
    />
  );
};

const Form = ({
  onSubmit,
  onPendingChange,
  ...props
}: OrganizationFormProps & OrganizationFormCallbacks) => {
  const { model, send } = React.useView(FormModel, props, {
    onEmit: (event) => {
      if (event._tag === "Submit") onSubmit?.(event.organization);
      else onPendingChange?.(event.pending);
    },
  });
  useEffect(() => () => onPendingChange?.(false), [onPendingChange]);
  const id = useId();
  const locale = formLocale(props.locale);
  const editingLocale = model.editingLocale ?? locale;
  const m = formMessages(props, locale);
  const organization = profileOrganization(props, model);
  const defaults = profileDefaults(organization);
  const labels = contactSpecs(m);
  const issue = profileIssue(m, props, model.issue);
  const { pending } = model;

  const field = (
    name: string,
    label: string,
    value: string,
    error?: string,
    type = "text",
  ) => {
    const fieldId = `${id}-${name}`;
    return (
      <Field key={name} data-invalid={Boolean(error)}>
        <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>
        <Input
          id={fieldId}
          name={name}
          type={type}
          {...(name === "slug" ? { value } : { defaultValue: value })}
          onChange={
            name === "slug" || name === "enName" || name === "frName"
              ? ({ currentTarget }) =>
                  send(profileInputChanged(name, currentTarget.value, locale))
              : undefined
          }
          disabled={pending}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${fieldId}-error` : undefined}
        />
        {error && <FieldError id={`${fieldId}-error`}>{error}</FieldError>}
      </Field>
    );
  };

  const image = (
    name: typeof OrganizationProfileImageField.Type,
    label: string,
    stored?: string | null,
  ) => {
    const draft = model.images?.[name];
    const file = draft ? Redacted.value(draft) : undefined;
    const source =
      draft === undefined ? assetUrl(stored, props.baseUrl) : undefined;
    const size = name.endsWith("Logo")
      ? profileImageSizes.logo
      : profileImageSizes.icon;
    return (
      <Field>
        <FieldLabel htmlFor={`${id}-${name}`}>{label}</FieldLabel>
        <FileInput
          key={`${name}-${draft === null ? "clear" : "image"}`}
          accept="image/*"
          id={`${id}-${name}`}
          name={name}
          title={file?.name ?? label}
          canClear={!pending && Boolean(file || source)}
          {...(file ? { file } : {})}
          image={{
            alt: "",
            width: size.width,
            height: size.height,
            ...(source ? { src: source } : {}),
          }}
          locale={locale}
          onChange={(next) =>
            send(
              Message.ImageChanged({ field: name, file: Redacted.make(next) }),
            )
          }
          onClear={() =>
            send(Message.ImageChanged({ field: name, file: null }))
          }
        />
        <p className="text-muted-foreground text-xs">
          {profileImageSizeHint(
            locale,
            size.suggestedWidth,
            size.suggestedHeight,
          )}
        </p>
      </Field>
    );
  };

  const contactRows = (group: ContactGroup) => {
    const { add, title, fields } = labels[group];
    return (
      <ContactMethodsGroup key={group} {...(title ? { title } : {})}>
        {profileRows(model, defaults, group).map((row) => {
          const initial = defaults[group]?.[row];
          const phone = defaults.phones?.[row];
          const values = decodeContact(initial);
          return (
            <div key={row} className={contactMethodsClasses.row}>
              {group === "phones" ? (
                <ContactPhoneField
                  draft={model.phones?.[row] ?? contactPhoneDraft(phone?.number ?? "", phone?.extension ?? "")}
                  label={m.organization_contact_phone_type()}
                  locale={locale}
                  disabled={pending}
                  onChange={(draft) => send(Message.PhoneChanged({ row, draft }))}
                />
              ) : Object.entries(fields).map(([key, label]) => {
                const name = profileFieldName(group, row, key);
                const raw =
                  values._tag === "Some" ? values.value[key] : undefined;
                const value = isText(raw) ? raw : "";
                if (key !== "platform")
                  return field(
                    name,
                    label,
                    value,
                    undefined,
                    key === "email" ? "email" : key === "url" ? "url" : "text",
                  );
                const selectId = `${id}-${name}`;
                const platform =
                  model.socialPlatforms?.[row] ??
                  (isPlatform(value) ? value : "facebook");
                return (
                  <Field key={name}>
                    <FieldLabel id={`${selectId}-label`} htmlFor={selectId}>
                      {label}
                    </FieldLabel>
                    <Select
                      value={platform}
                      name={name}
                      disabled={pending}
                      onValueChange={(next) => {
                        if (isPlatform(next))
                          send(
                            Message.SocialPlatformPicked({
                              row,
                              platform: next,
                            }),
                          );
                      }}
                    >
                      <SelectTrigger
                        id={selectId}
                        aria-labelledby={`${selectId}-label`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SocialPlatform.literals.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                );
              })}
              {languages.map((language) => (
                <div
                  key={language}
                  className={language === editingLocale ? "contents" : "hidden"}
                >
                  {field(
                    profileFieldName(group, row, language),
                    m.organization_contact_label(),
                    initial?.translations.find(
                      ({ locale }) => locale === language,
                    )?.label ?? "",
                  )}
                </div>
              ))}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={contactMethodsClasses.remove}
                aria-label={m.organization_contact_remove()}
                disabled={pending}
                onClick={() => send(Message.ContactRowChanged({ group, row }))}
              >
                <Trash2 size={16} aria-hidden="true" />
              </Button>
            </div>
          );
        })}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={contactMethodsClasses.add}
          disabled={pending}
          onClick={() => send(Message.ContactRowChanged({ group }))}
        >
          <Plus size={16} aria-hidden="true" />
          {add}
        </Button>
      </ContactMethodsGroup>
    );
  };

  return (
    <div className="grid gap-4">
      <div className="w-fit">
        <EditingLocaleSwitcher
          locale={locale}
          value={editingLocale}
          onValueChange={(value) =>
            send(Message.EditingLocaleChanged({ locale: formLocale(value) }))
          }
        />
      </div>
      <form
        key={model.version}
        className={classes.form}
        noValidate
        aria-busy={pending}
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (pending) return;
          const fields = Object.fromEntries(
            Array.from(new FormData(event.currentTarget), ([key, value]) =>
              isText(value) ? [[key, value] as const] : [],
            ).flat(),
          );
          send(profileSubmission(fields, locale));
        }}
      >
        {languages.map((language) => {
          const translation = defaults.translations.find(
            ({ locale }) => locale === language,
          );
          return (
            <fieldset
              key={language}
              disabled={pending}
              className={language === editingLocale ? "contents" : "hidden"}
            >
              {field(
                `${language}Name`,
                m.organization_translation_name(),
                translation?.name ??
                  (language === "en" ? (organization?.name ?? "") : ""),
                model.issue === "name" && language === editingLocale
                  ? m.organization_name_required()
                  : undefined,
              )}
              {image(
                `${language}Logo`,
                m.organization_logo(),
                translation?.logo,
              )}
              {image(
                `${language}Icon`,
                m.organization_icon(),
                translation?.icon,
              )}
            </fieldset>
          );
        })}
        {field(
          "slug",
          m.organization_slug(),
          model.slug ?? organization?.slug ?? "",
          model.issue === "slug" ? m.organization_slug_required() : undefined,
        )}
        <ContactMethodsSection title={m.organization_contact()}>
          {contactGroups
            .filter((group) => group !== "addresses")
            .map(contactRows)}
        </ContactMethodsSection>
        <ContactMethodsSection title={m.organization_address()}>
          {contactRows("addresses")}
        </ContactMethodsSection>
        {issue && <FieldError>{issue}</FieldError>}
        <Button type="submit" disabled={pending}>
          {organization ? m.organization_save() : m.organization_create_title()}
        </Button>
      </form>
    </div>
  );
};

export const OrganizationProfileForm = (
  props: OrganizationProfileFormProps & OrganizationFormCallbacks = {},
) => {
  const auth = useAuth();
  const session = auth
    ? AsyncResult.getOrElse(auth.sessionResult, () => null)
    : null;
  const { baseUrl, organizationId, source } = profileEditScope(props, {
    baseUrl: auth?.baseUrl,
    session,
  });
  const { model } = useStandaloneAuthQueries({
    baseUrl,
    organizationId,
    loadSession: false,
    loadActiveOrganization: !props.organization && organizationId !== undefined,
  });
  const organization = profileEditTarget(
    props,
    organizationId,
    AsyncResult.getOrElse(model.activeOrganization, () => null),
  );
  return organization ? (
    <OrganizationForm
      key={JSON.stringify([baseUrl, organization.id, source?.session?.user.id])}
      {...props}
      baseUrl={baseUrl}
      organization={organization}
    />
  ) : null;
};
