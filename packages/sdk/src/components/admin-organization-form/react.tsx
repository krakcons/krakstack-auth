import { useAtomSubscribe, useAtomValue } from "@effect/atom-react";
import { FormBuilder, FormReact } from "@lucas-barake/effect-form-react";
import { Schema } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import { useState } from "react";

import { ImageField, SubmitButton, SubmitError, TextField } from "@krak-stack/registry/effect-form";
import { Dialog } from "@/components/ui/dialog";
import type { AdminOrganization } from "../../admin/schema.js";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  SingleSearchableSelectField,
} from "../appearance.js";
import { authClientApi } from "../auth-client-api.js";
import { useAuth } from "../auth-provider/react.js";
import {
  organizationFormCopy,
  organizationFormDefaults,
  organizationParentOptions,
  organizationParentPage,
  saveOrganization,
} from "./index.js";
import { OrganizationFormInputs, type AdminOrganizationFormProps } from "./schema.js";
import { organizationFormClasses as classes } from "./classes.js";

const organizationOptionsAtom = Atom.family((baseUrl?: string) =>
  authClientApi(baseUrl).query("admin", "listOrganizations", {
    query: organizationParentPage,
    timeToLive: "1 minute",
    reactivityKeys: ["organizations"],
  }),
);

const fields = OrganizationFormInputs.fields;
const organizationFormBuilder = FormBuilder.empty
  .addField("name", Schema.NonEmptyString)
  .addField("slug", fields.slug)
  .addField("logo", fields.logo)
  .addField("parentId", fields.parentId);

const makeOrganizationForm = ({ baseUrl, organization }: AdminOrganizationFormProps) =>
  FormReact.make(organizationFormBuilder, {
    runtime: authClientApi(baseUrl).runtime,
    fields: {
      name: TextField,
      slug: TextField,
      logo: ImageField,
      parentId: SingleSearchableSelectField,
    },
    mode: { validation: "onSubmit" },
    onSubmit: (_, { decoded }) => saveOrganization(baseUrl, organization?.id, decoded),
  });

export function AdminOrganizationForm({
  onClose,
  onSaved,
  ...props
}: AdminOrganizationFormProps & {
  onClose: () => void;
  onSaved: (organization: AdminOrganization) => void;
}) {
  const auth = useAuth();
  const m = organizationFormCopy(props, auth?.locale);
  const baseUrl = props.baseUrl ?? auth?.baseUrl;
  const options = useAtomValue(organizationOptionsAtom(baseUrl));
  const organizations = AsyncResult.getOrElse(
    AsyncResult.map(options, ({ data }) => data),
    () => [],
  );
  const [form] = useState(() => makeOrganizationForm({ ...props, baseUrl }));
  const submitResult = useAtomValue(form.submit);
  useAtomSubscribe(form.submit, (result) => {
    if (!AsyncResult.isSuccess(result)) return;
    onSaved(result.value);
    onClose();
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{m.title}</DialogTitle>
          <DialogDescription>{m.description}</DialogDescription>
        </DialogHeader>
        <form.Initialize defaultValues={organizationFormDefaults({ ...props, baseUrl })}>
          <div className={classes.form}>
            <form.name autoFocus label={m.field_name} />
            <form.slug description={m.organization_slug_description} label={m.organization_slug} />
            <form.logo
              label={m.organization_field_logo_url}
              size={{
                width: 140,
                height: 40,
                suggestedWidth: 512,
                suggestedHeight: 512,
              }}
            />
            <form.parentId
              description={m.organization_parent_description}
              emptyLabel={m.organization_parent_empty}
              items={organizationParentOptions(
                organizations,
                props.organization,
                m.organization_parent_none,
              )}
              label={m.organization_parent}
              placeholder={m.organization_parent_none}
            />
            <SubmitError result={submitResult} />
            <SubmitButton form={form}>{m.form_submit}</SubmitButton>
          </div>
        </form.Initialize>
      </DialogContent>
    </Dialog>
  );
}
