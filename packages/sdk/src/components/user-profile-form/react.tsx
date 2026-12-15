import { Redacted, Schema } from "effect";
import { Component } from "effect/ui";
import { Plus, X } from "lucide-react";
import { useEffect, useId } from "react";

import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { EditingLocaleSwitcher } from "@krak-stack/registry/editing-locale-switcher";
import { FileInput } from "@krak-stack/registry/file-input";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ContactMethodsGroup, ContactMethodsSection } from "../contact-methods/react.js";
import { contactMethodsClasses } from "../contact-methods/classes.js";
import { contactPhoneDraft } from "../contact-methods/phone.js";
import { ContactPhoneField } from "../contact-methods/phone.react.js";
import { profileImageSizeHint, profileImageSizes } from "../profile-image.js";
import {
  Column,
  Group,
  Message,
  SaveUserButtonProfile,
  contactLimit,
  socialPlatforms,
  userProfileCopy,
  userProfileFormBehaviours,
  userProfileFormOptions,
  userProfileIssue,
} from "./index.js";
import { useSelfServiceIdentity } from "../user-button/self-service-react.js";
import type { UserProfileFormDialogProps, UserProfileFormProps } from "./schema.js";

export type { UserProfileFormProps } from "./schema.js";

const ProfileModel = React.component(userProfileFormOptions)
  .make(userProfileFormBehaviours)
  .pipe(Component.provide(SaveUserButtonProfile.live));

export const UserProfileFormFields = ({
  onSubmit,
  onPendingChange,
  ...props
}: UserProfileFormDialogProps & { onSubmit?: () => void; onPendingChange?: (pending: boolean) => void }) => {
  const { model, send } = React.useView(ProfileModel, props, {
    onEmit: (event) => {
      if (event._tag === "Submit") onSubmit?.();
      else onPendingChange?.(event.pending);
    },
  });
  useEffect(() => () => onPendingChange?.(false), [onPendingChange]);
  const m = userProfileCopy(props);
  const issue = userProfileIssue(model.issue, m);
  const nameInvalid = model.issue?.kind === "name";
  const id = useId();
  const file = model.imageFile && Redacted.value(model.imageFile);
  const image = model.imageRemoved ? undefined : props.image || undefined;
  const group = (type: typeof Group.Type, title: string, valueLabel: string, add: string) => (
    <ContactMethodsGroup title={title}>
      {type === "emails" && (
        <Field className={contactMethodsClasses.primary}>
          <FieldLabel htmlFor={`${id}-primary`}>{m.user_contact_primary()}</FieldLabel>
          <Input id={`${id}-primary`} type="email" value={props.email} readOnly />
        </Field>
      )}
      {model.contacts[type].map((row) => {
        const fieldId = `${id}-${type}-${row.id}`;
        const edit = (column: typeof Column.Type, value: string) =>
          send(Message.Edit({ group: type, id: row.id, column, value }));
        return (
          <div className="grid gap-3 rounded-md border p-3 sm:grid-cols-2" key={row.id}>
            {type === "phones" ? (
              <ContactPhoneField
                draft={row.phoneDraft ?? contactPhoneDraft(row.value, row.extension)}
                label={valueLabel}
                locale={props.locale}
                disabled={model.pending}
                onChange={(draft) => send(Message.EditPhone({ id: row.id, draft }))}
              />
            ) : <Field>
              <FieldLabel htmlFor={`${fieldId}-value`}>{valueLabel}</FieldLabel>
              <Input
                id={`${fieldId}-value`}
                type={type === "emails" ? "email" : "url"}
                value={row.value}
                onChange={(event) => edit("value", event.currentTarget.value)}
              />
            </Field>}
            {type === "socials" && (
              <Field>
                <FieldLabel htmlFor={`${fieldId}-platform`}>{m.user_contact_platform()}</FieldLabel>
                <Select
                  value={row.platform}
                  onValueChange={(value) => value && edit("platform", value)}
                  disabled={model.pending}
                >
                  <SelectTrigger id={`${fieldId}-platform`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {socialPlatforms.map(({ value, label }) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor={`${fieldId}-label`}>{m.user_contact_label()}</FieldLabel>
              <Input
                id={`${fieldId}-label`}
                value={row.labels[model.editingLocale]}
                onChange={(event) => edit("label", event.currentTarget.value)}
              />
            </Field>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={m.user_contact_remove()}
              onClick={() => send(Message.Remove({ group: type, id: row.id }))}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        className="w-fit"
        disabled={model.pending || model.contacts[type].length >= contactLimit(type)}
        onClick={() => send(Message.Add({ group: type }))}
      >
        <Plus aria-hidden="true" /> {add}
      </Button>
    </ContactMethodsGroup>
  );

  return (
          <form
            className="grid gap-4"
            noValidate
            aria-busy={model.pending}
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              const name = new FormData(event.currentTarget).get("name");
              send(Message.Submit({ name: Schema.is(Schema.String)(name) ? name : "" }));
            }}
          >
            <fieldset disabled={model.pending} className="grid gap-4">
              <Field>
                <FieldLabel htmlFor={`${id}-image`}>
                  {m.user_profile_photo_upload_label()}
                </FieldLabel>
                <FileInput
                  key={model.imageKey}
                  id={`${id}-image`}
                  name="image"
                  accept="image/*"
                  title={m.user_profile_photo_upload_label()}
                  locale={props.locale}
                  canClear={!model.pending && Boolean(file || image)}
                  {...(file ? { file } : {})}
                  image={{
                    alt: "",
                    width: profileImageSizes.icon.width,
                    height: profileImageSizes.icon.height,
                    ...(image ? { src: image } : {}),
                  }}
                  onChange={(next) => send(Message.Image({ file: Redacted.make(next) }))}
                  onClear={() => send(Message.RemoveImage())}
                />
                <p className="text-muted-foreground text-xs">
                  {profileImageSizeHint(
                    props.locale,
                    profileImageSizes.icon.suggestedWidth,
                    profileImageSizes.icon.suggestedHeight,
                  )}
                </p>
              </Field>
              <Field data-invalid={nameInvalid}>
                <FieldLabel htmlFor={`${id}-name`}>{m.user_form_name_label()}</FieldLabel>
                <Input
                  id={`${id}-name`}
                  name="name"
                  autoComplete="name"
                  value={model.name}
                  required
                  aria-invalid={nameInvalid}
                  aria-describedby={nameInvalid ? `${id}-name-error` : undefined}
                  onChange={(event) => send(Message.Name({ value: event.currentTarget.value }))}
                />
                {nameInvalid && <FieldError id={`${id}-name-error`}>{issue}</FieldError>}
              </Field>
              <Separator />
              <ContactMethodsSection
                title={m.user_contact_title()}
                description={m.user_contact_description()}
                localeControl={
                  <EditingLocaleSwitcher
                    locale={props.locale}
                    value={model.editingLocale}
                    onValueChange={(value) => {
                      if (value === "en" || value === "fr") send(Message.Locale({ locale: value }));
                    }}
                  />
                }
              >
                {group(
                  "emails",
                  m.user_contact_email_type(),
                  m.user_contact_email_type(),
                  m.user_contact_add_email(),
                )}
                {group(
                  "phones",
                  m.user_contact_phone_type(),
                  m.user_contact_phone_type(),
                  m.user_contact_add_phone(),
                )}
                {group(
                  "websites",
                  m.user_contact_website_type(),
                  m.user_contact_url(),
                  m.user_contact_add_website(),
                )}
                {group(
                  "socials",
                  m.user_contact_social_type(),
                  m.user_contact_url(),
                  m.user_contact_add_social(),
                )}
              </ContactMethodsSection>
            </fieldset>
            {issue && !nameInvalid && <FieldError>{issue}</FieldError>}
            <Button type="submit" className="justify-self-end" disabled={model.pending}>
              {m.user_form_submit()}
            </Button>
          </form>
  );
};

export const UserProfileForm = ({
  onSubmit,
  ...props
}: UserProfileFormProps & { onSubmit?: () => void }) => {
  const identity = useSelfServiceIdentity(props);
  if (!identity) return null;
  const { key, ...dialogProps } = identity;
  return <UserProfileFormFields key={key} {...dialogProps} onSubmit={onSubmit} />;
};
