import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { PermissionsInput } from "@krak-stack/registry/permissions-input/react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Component } from "effect/ui";
import { useId } from "react";
import { managedApiKeyLayers, permissionGroups } from "../api-key-management/index.js";
import { apiKeyFormBehaviours, apiKeyFormCopy, apiKeyFormKey, apiKeyFormOptions } from "./index.js";
import {
  ApiKeyFormMessage as Message,
  type ApiKeyFormEvent,
  type ApiKeyFormProps,
} from "./schema.js";

export type { ApiKeyFormEvent, ApiKeyFormProps } from "./schema.js";

type Props = ApiKeyFormProps & {
  onSubmit: (event: Extract<ApiKeyFormEvent, { _tag: "Submit" }>) => void;
  onPendingChange?: (pending: boolean) => void;
};

const FormModel = React.component(apiKeyFormOptions)
  .make(apiKeyFormBehaviours)
  .pipe(Component.provide(managedApiKeyLayers));

const ScopedForm = ({ onSubmit, onPendingChange, ...props }: Props) => {
  const { model, send } = React.useView(FormModel, props, {
    onEmit: (event) => {
      if (event._tag === "Submit") onSubmit(event);
      else onPendingChange?.(event.pending);
    },
  });
  const id = useId();
  const copy = apiKeyFormCopy(props);
  const editing = Boolean(props.keyData);
  const { draft, pending, completed, issue } = model;
  const disabled = pending || completed;
  return (
    <form
      className="grid gap-4"
      noValidate
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        send(Message.Submit());
      }}
    >
      <Field data-invalid={issue === "name"}>
        <FieldLabel htmlFor={`${id}-name`}>{copy.name}</FieldLabel>
        <Input
          id={`${id}-name`}
          name="name"
          required
          disabled={disabled}
          value={draft.name}
          aria-invalid={issue === "name"}
          aria-describedby={issue === "name" ? `${id}-name-error` : undefined}
          onChange={({ currentTarget }) => send(Message.Name({ value: currentTarget.value }))}
        />
        {issue === "name" && <FieldError id={`${id}-name-error`}>{copy.invalidName}</FieldError>}
      </Field>
      {editing && (
        <Field orientation="horizontal">
          <Checkbox
            id={`${id}-enabled`}
            name="enabled"
            disabled={disabled}
            checked={draft.enabled}
            onCheckedChange={(checked) => send(Message.Enabled({ value: checked }))}
          />
          <FieldLabel htmlFor={`${id}-enabled`}>{copy.enabled}</FieldLabel>
        </Field>
      )}
      <Field data-invalid={issue === "referrers"}>
        <FieldLabel htmlFor={`${id}-referrers`}>{copy.referrers}</FieldLabel>
        <Textarea
          id={`${id}-referrers`}
          name="referrers"
          disabled={disabled}
          placeholder={copy.referrersPlaceholder}
          rows={3}
          value={draft.referrers}
          aria-invalid={issue === "referrers"}
          aria-describedby={`${id}-referrers-description${issue === "referrers" ? ` ${id}-referrers-error` : ""}`}
          onChange={({ currentTarget }) => send(Message.Referrers({ value: currentTarget.value }))}
        />
        <FieldDescription id={`${id}-referrers-description`}>
          {copy.referrersDescription}
        </FieldDescription>
        {issue === "referrers" && (
          <FieldError id={`${id}-referrers-error`}>
            {copy.invalidReferrer(model.invalidReferrer ?? "")}
          </FieldError>
        )}
      </Field>
      <PermissionsInput
        title={copy.permissions}
        description={copy.permissionsDescription}
        selectAllLabel={copy.selectAll}
        clearAllLabel={copy.clearAll}
        groups={permissionGroups(props)}
        selected={draft.selected}
        disabled={disabled}
        onChange={({ ids, checked }) => send(Message.Permissions({ ids, checked }))}
      />
      {(issue === "create" || issue === "edit") && (
        <p className="text-destructive text-sm" role="alert">
          {issue === "create" ? copy.createError : copy.editError}
        </p>
      )}
      <Button type="submit" disabled={disabled}>
        {copy.submit}
      </Button>
    </form>
  );
};

/** The host owns the submitted secret and must discard it after reveal. */
export const ApiKeyForm = (props: Props) => {
  const locale = useKrakstackLocale(props.locale);
  return <ScopedForm {...props} locale={locale} key={apiKeyFormKey(props)} />;
};
