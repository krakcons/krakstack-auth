import { CopyButton } from "@krak-stack/registry/copy-button/react";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { Button } from "@/components/ui/button";
import { Redacted } from "effect";
import { Component } from "effect/ui";
import { ArrowLeft, Plus } from "lucide-react";
import { useEffect, useId } from "react";
import { ApiKeyForm } from "../api-key-form/react.js";
import { ApiKeysTable } from "../api-keys-table/react.js";
import { DialogDescription, DialogTitle } from "../appearance.js";
import { ScrollableDialogBody, ScrollableDialogHeader } from "../scrollable-dialog.js";
import {
  apiKeyCopy,
  apiKeyPanelBehaviours,
  apiKeyPanelHeading,
  apiKeyPanelOptions,
  apiKeyTargetKey,
  managedApiKeyLayers,
} from "./index.js";
import { ApiKeyPanelMessage as Message, type ApiKeyPanelProps } from "./schema.js";

export type { ApiKeyPanelProps } from "./schema.js";

type Props = ApiKeyPanelProps & { inDialog?: boolean };

const PanelModel = React.component(apiKeyPanelOptions)
  .make(apiKeyPanelBehaviours)
  .pipe(Component.provide(managedApiKeyLayers));

const ScopedPanel = ({ inDialog, ...props }: Props) => {
  const { model, send } = React.useView(PanelModel, props);
  const id = useId();
  const { messages: m, feedback, locale } = apiKeyCopy(props);
  const { screen, pending, issue, secret } = model;
  useEffect(
    () => () => {
      if (secret) Redacted.wipeUnsafe(secret);
    },
    [secret],
  );
  const list = screen === "list";
  const { title, description } = apiKeyPanelHeading(props, screen, m);
  const titleId = props.dialogHeaderIds?.title ?? id;
  const descriptionId = props.dialogHeaderIds?.description;
  const heading = (
    <>
      {!list && (
        <Button
          className="h-auto w-fit p-0"
          type="button"
          variant="link"
          disabled={pending}
          onClick={() => send(Message.Back())}
        >
          <ArrowLeft />
          {m.user_api_key_back()}
        </Button>
      )}
      <div className="flex min-w-0 flex-col gap-2">
        {inDialog ? (
          <DialogTitle className="text-2xl">{title}</DialogTitle>
        ) : (
          <h2 id={titleId} className="text-xl font-semibold">
            {title}
          </h2>
        )}
        {inDialog ? (
          <DialogDescription>{description}</DialogDescription>
        ) : (
          <p id={descriptionId} className="text-muted-foreground text-sm">
            {description}
          </p>
        )}
      </div>
      {list && (
        <Button
          className="w-fit"
          type="button"
          disabled={pending}
          onClick={() => send(Message.Create())}
        >
          <Plus />
          {m.user_api_key_create_title()}
        </Button>
      )}
    </>
  );
  const body = list ? (
    <div className="min-w-0 space-y-3">
      {issue === "delete" && (
        <p role="alert" className="text-destructive text-sm">
          {m.user_api_key_delete_error()}
        </p>
      )}
      {model.feedback && (
        <p role="status" className="text-muted-foreground text-sm">
          {feedback[model.feedback]}
        </p>
      )}
      <ApiKeysTable
        {...props}
        pending={pending}
        onEdit={(row) => send(Message.Edit({ row }))}
        onDelete={(keyId) => send(Message.Delete({ keyId }))}
      />
    </div>
  ) : screen === "created" && secret ? (
    <div className="bg-muted/50 flex min-w-0 items-center gap-3 rounded-md border px-3 py-2">
      <code className="min-w-0 flex-1 overflow-x-auto text-sm whitespace-nowrap">
        {Redacted.value(secret)}
      </code>
      <CopyButton
        className="shrink-0"
        variant="ghost"
        locale={locale}
        value={Redacted.value(secret)}
        messages={{
          [locale]: {
            copy: m.user_api_key_copy(),
            copied: m.user_api_key_copied(),
            copyFailed: feedback.copyFailed,
          },
        }}
      />
    </div>
  ) : (
    <ApiKeyForm
      {...props}
      keyData={model.editing}
      onSubmit={({ secret }) => send(secret ? Message.Created({ secret }) : Message.Saved())}
      onPendingChange={(pending) => send(Message.FormPending({ pending }))}
    />
  );
  return inDialog ? (
    <>
      <ScrollableDialogHeader>{heading}</ScrollableDialogHeader>
      <ScrollableDialogBody>{body}</ScrollableDialogBody>
    </>
  ) : (
    <section className="grid min-w-0 gap-4" aria-labelledby={titleId}>
      <header className="grid gap-4">{heading}</header>
      {body}
    </section>
  );
};

/** Supply an authorized target. The panel does not grant access or switch auth context. */
export const ApiKeyManagementPanel = (props: Props) => {
  const locale = useKrakstackLocale(props.locale);
  return <ScopedPanel {...props} locale={locale} key={apiKeyTargetKey(props)} />;
};
