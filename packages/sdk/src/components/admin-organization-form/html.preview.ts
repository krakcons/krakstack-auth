import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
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
const Message = UiSchema.TaggedEnum({
  Saved: { name: Schema.String },
}).annotate({
  identifier: "AdminOrganizationFormPreviewMessage",
});
const demo = {
  en: organizationFormPreview("en"),
  fr: organizationFormPreview("fr"),
};

export const Preview = Html.component({
  name: "AdminOrganizationFormPreview",
  props: Props,
  model: Schema.NullOr(Schema.String),
  message: Message,
  restore: false,
}).make({
  init: () => null,
  update: { Saved: (_, { name }) => name },
  view: (h, saved) => {
    const example = demo[h.props.locale];
    return h.div.children(
      AdminOrganizationFormLive(h, {
        props: example.props,
        onEmit: {
          Closed: () => undefined,
          Saved: ({ organization }) =>
            Message.Saved({ name: organization.name }),
        },
      }),
      saved && h.p.attr("role", "status").children(saved),
    );
  },
});

export const mountPreview = (props: typeof Props.Type) =>
  makeHtmlPreviewMount(Preview, props);
