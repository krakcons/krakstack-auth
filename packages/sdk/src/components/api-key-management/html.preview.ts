import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { m } from "@/paraglide/messages";
import { ApiKeyFormLive } from "../api-key-form/html.js";
import { ApiKeysTableLive } from "../api-keys-table/html.js";
import { ApiKeyManagementPanelLive } from "./html.js";
import { apiKeyPreview } from "./index.preview.js";
import { ApiKeyPanelProps } from "./schema.js";

const Props = Schema.Struct({
  ...ApiKeyPanelProps.fields,
  locale: Schema.Literals(["en", "fr"]),
  example: Schema.Literals(["panel", "table", "form"]),
}).annotate({ identifier: "ApiKeyDocsPreviewProps" });
const Message = UiSchema.TaggedEnum({ Saved: {} }).annotate({ identifier: "ApiKeyDocsPreviewMessage" });

export const Preview = Html.component({
  name: "ApiKeyDocsPreview",
  props: Props,
  model: Schema.Boolean,
  message: Message,
  restore: false,
}).make({
  init: () => false,
  update: { Saved: () => true },
  view: (h, saved) => {
    const { example, ...props } = h.props;
    if (example === "panel") return ApiKeyManagementPanelLive(h, { props });
    if (example === "table") return ApiKeysTableLive(h, { props });
    return h.div.children(
      ApiKeyFormLive(h, {
        props,
        onEmit: (event) => event._tag === "Submit" && event.secret ? Message.Saved() : undefined,
      }),
      saved && h.p.attr("role", "status").children(m.audit_event_api_key_created({}, { locale: props.locale })),
    );
  },
});

export const mountApiKeyPreview = ({ example, locale }: Pick<typeof Props.Type, "example" | "locale">) =>
  makeHtmlPreviewMount(Preview, { ...apiKeyPreview(locale, example), example, locale });

export const mountPreview = ({ locale }: Pick<typeof Props.Type, "locale">) =>
  mountApiKeyPreview({ example: "panel", locale });
