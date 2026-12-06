import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { OrganizationCreateForm } from "../organization-create-form/html.js";
import { OrganizationProfileForm } from "./html.js";
import { organizationFormPreview } from "./index.preview.js";

const Props = Schema.Struct({
  locale: Schema.Literals(["en", "fr"]),
  mode: Schema.Literals(["create", "profile"]),
}).annotate({ identifier: "OrganizationFormPreviewProps" });
const Message = UiSchema.TaggedEnum({ Saved: { name: Schema.String } }).annotate({
  identifier: "OrganizationFormPreviewMessage",
});

export const Preview = Html.component({
  name: "OrganizationFormDocsPreview",
  props: Props,
  model: Schema.NullOr(Schema.String),
  message: Message,
  restore: false,
}).make({
  init: () => null,
  update: { Saved: (_, { name }) => name },
  view: (h, saved) => {
    const demo = organizationFormPreview(h.props.locale, h.props.mode);
    const onEmit = {
      Closed: () => undefined,
      PendingChanged: () => undefined,
      Saved: ({ organization }: { organization: { name: string } }) => Message.Saved({ name: organization.name }),
    };
    return h.div.children(
      h.props.mode === "create"
        ? OrganizationCreateForm(h, { props: demo.createProps, onEmit })
        : OrganizationProfileForm(h, { props: demo.profileProps, onEmit }),
      saved && h.p.attr("role", "status").children(saved),
    );
  },
});

export const mountOrganizationForm = (props: typeof Props.Type) =>
  makeHtmlPreviewMount(Preview, props);

export const mountPreview = (props: Pick<typeof Props.Type, "locale">) =>
  mountOrganizationForm({ ...props, mode: "profile" });
