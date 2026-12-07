import { CopyButton } from "@krak-stack/registry/copy-button/html";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { ArrowLeft, Plus } from "@krak-stack/registry/lucide-effect";
import { Button } from "@/components/effectcn/button";
import { DialogHeader, dialogHeaderDivider } from "@/components/effectcn/dialog";
import { Redacted } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { ApiKeyForm } from "../api-key-form/html.js";
import { apiKeyFormKey } from "../api-key-form/index.js";
import { ApiKeysTable } from "../api-keys-table/html.js";
import {
  apiKeyCopy,
  apiKeyPanelBehaviours,
  apiKeyPanelHeading,
  apiKeyPanelOptions,
  apiKeyTargetKey,
  managedApiKeyLayers,
} from "./index.js";
import { ApiKeyPanelMessage as Message } from "./schema.js";

export { ListManagedApiKeys, WriteManagedApiKey, managedApiKeyLayers } from "./index.js";
export type { ApiKeyPanelProps } from "./schema.js";

export const ApiKeyManagementPanel = Html.component({
  ...apiKeyPanelOptions,
  reads: { locale: krakstackLocaleRead },
}).make({
  ...apiKeyPanelBehaviours,
  view: (h, model) => {
    const props = { ...h.props, locale: h.props.locale ?? h.reads.locale?.locale };
    const { messages: m, feedback, locale } = apiKeyCopy(props);
    const { screen, pending, issue, secret } = model;
    const titleId = props.dialogHeaderIds?.title ?? h.id("title");
    const descriptionId = props.dialogHeaderIds?.description;
    const list = screen === "list";
    const { title, description } = apiKeyPanelHeading(props, screen, m);
    const status = (text: string) =>
      h.p.class("text-muted-foreground text-sm").attr("role", "status").children(text);
    const formProps = { ...props, keyData: model.editing };
    return h.section
      .class("grid min-w-0 gap-4")
      .attr("aria-labelledby", descriptionId ? undefined : titleId)
      .children(
        DialogHeader(h, { class: dialogHeaderDivider }).children(
          !list &&
            Button(h, {
              props: { type: "button", disabled: pending },
              variant: "link",
              class: "w-fit p-0",
              onPress: Message.Back(),
            }).children(ArrowLeft(h, { size: 16 }), m.user_api_key_back()),
          h.h2.class("text-xl font-semibold").attr("id", titleId).children(title),
          h.p
            .attr("id", descriptionId)
            .class("text-muted-foreground text-sm")
            .children(description),
          list &&
            Button(h, {
              props: { type: "button", disabled: pending },
              class: "w-fit",
              onPress: Message.Create(),
            }).children(Plus(h, { size: 16 }), m.user_api_key_create_title()),
        ),
        list
          ? h.div.class("min-w-0 space-y-3").children(
              issue === "delete" &&
                h.p
                  .class("text-destructive text-sm")
                  .attr("role", "alert")
                  .children(m.user_api_key_delete_error()),
              model.feedback === "saved" && status(feedback.saved),
              model.feedback === "removed" && status(feedback.removed),
              ApiKeysTable(h, {
                key: apiKeyTargetKey(props),
                props: { ...props, canEdit: true, canDelete: true, pending },
                onEmit: (event) => event,
              }),
            )
          : screen === "created" && secret
            ? h.div
                .class("bg-muted/50 flex min-w-0 items-center gap-3 rounded-md border px-3 py-2")
                .children(
                  h.code
                    .class("min-w-0 flex-1 overflow-x-auto text-sm whitespace-nowrap")
                    .children(Redacted.value(secret)),
                  CopyButton(h, {
                    props: {
                      value: secret,
                      locale,
                      variant: "ghost",
                      className: "shrink-0",
                      messages: {
                        [locale]: {
                          copy: m.user_api_key_copy(),
                          copied: m.user_api_key_copied(),
                          copyFailed: feedback.copyFailed,
                        },
                      },
                    },
                  }),
                )
            : ApiKeyForm(h, {
                key: apiKeyFormKey(formProps),
                props: formProps,
                onEmit: {
                  FormPending: (event) => event,
                  Submit: ({ secret }) => secret ? Message.Created({ secret }) : Message.Saved(),
                },
              }),
      );
  },
});

export const ApiKeyManagementPanelLive = ApiKeyManagementPanel.pipe(
  Component.provide(managedApiKeyLayers),
);
