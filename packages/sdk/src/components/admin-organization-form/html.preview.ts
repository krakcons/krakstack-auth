import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Button } from "@/components/effectcn/button";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { AdminOrganizationFormLive } from "./html.js";
import { organizationFormPreview } from "./index.preview.js";

const Props = Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }).annotate(
  {
    identifier: "AdminOrganizationFormPreviewProps",
  },
);
const Message = UiSchema.TaggedEnum({ Open: {}, Close: {} }).annotate({
  identifier: "AdminOrganizationFormPreviewMessage",
});
const demo = {
  en: organizationFormPreview("en"),
  fr: organizationFormPreview("fr"),
};

export const Preview = Html.component({
  name: "AdminOrganizationFormPreview",
  props: Props,
  model: Schema.Boolean,
  message: Message,
  restore: false,
}).make({
  init: () => false,
  update: { Open: () => true, Close: () => false },
  view: (h, open) => {
    const example = demo[h.props.locale];
    return h.div.children(
      Button(h, {
        props: { type: "button" },
        onPress: Message.Open(),
      }).children(example.open),
      open &&
        AdminOrganizationFormLive(h, {
          props: example.props,
          onEmit: {
            Closed: () => Message.Close(),
            Saved: () => Message.Close(),
          },
        }),
    );
  },
});

export const mountPreview = (props: typeof Props.Type) =>
  makeHtmlPreviewMount(Preview, props);
