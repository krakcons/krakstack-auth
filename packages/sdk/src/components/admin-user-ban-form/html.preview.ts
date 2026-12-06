import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { m } from "@/paraglide/messages";
import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { AdminUserBanForm } from "./html.js";
import { banFormPreview } from "./index.preview.js";
import { AdminUserBanFormPropsSchema } from "./schema.js";
import { adminUserBanFormLabels } from "./index.js";

const Props = Schema.Struct({
  ...AdminUserBanFormPropsSchema.fields,
  locale: Schema.Literals(["en", "fr"]),
}).annotate({ identifier: "AdminUserBanDocsPreviewProps" });
const Message = UiSchema.TaggedEnum({ Reset: {} }).annotate({
  identifier: "AdminUserBanDocsPreviewMessage",
});

export const Preview = Html.component({
  name: "AdminUserBanDocsPreview",
  props: Props,
  model: Schema.Number,
  message: Message,
  restore: false,
}).make({
  init: () => 0,
  update: { Reset: ({ model }) => model + 1 },
  view: (h, version) => {
    const { locale, action, user } = h.props;
    const copy = adminUserBanFormLabels(locale)[action];
    return h.div.children(
      h.p
        .class("mb-4 text-sm")
        .children(
          copy.description
            .replace("{name}", () => user.name)
            .replace("{email}", () => user.email),
        ),
      AdminUserBanForm(h, {
        key: String(version),
        props: h.props,
        onEmit: { Closed: () => Message.Reset(), Saved: () => Message.Reset() },
      }),
      h.p
        .class("text-muted-foreground mt-3 text-xs")
        .children(m.component_docs_demo_note({}, { locale })),
    );
  },
});

export const mountPreview = ({ locale }: AuthPreviewProps) =>
  makeHtmlPreviewMount(Preview, { ...banFormPreview(locale), locale });
