import { Button } from "@krak-stack/registry/effectcn/form";
import { makeHtmlPreviewMount } from "@krak-stack/registry/docs/html-preview";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { m } from "@/paraglide/messages";
import { OrganizationAccessRequired } from "./html.js";
import { organizationAccessScenario } from "./index.preview.js";

const Message = UiSchema.TaggedEnum({ Switched: {}, Reset: {} }).annotate({
  identifier: "OrganizationAccessPreviewMessage",
});

export const Preview = Html.component({
  name: "OrganizationAccessPreview",
  props: Schema.Struct({ locale: Schema.Literals(["en", "fr"]) }).annotate({
    identifier: "OrganizationAccessPreviewProps",
  }),
  model: Schema.Boolean,
  message: Message,
  restore: false,
}).make({
  init: () => false,
  update: { Switched: () => true, Reset: () => false },
  view: (h, switched) => {
    const { locale } = h.props;
    const scenario = organizationAccessScenario(locale);
    return h.div.children(
      h.div.class("flex justify-center").children(
        OrganizationAccessRequired(h, {
          props: {
            ...scenario.props,
            locale,
            accountEmail: switched ? undefined : scenario.accountEmail,
          },
          onEmit: { SwitchRequested: () => Message.Switched() },
          slots: {
            actions: switched
              ? h.div.class("grid w-full gap-2").children(
                  h.p
                    .attr("role", "status")
                    .class("text-muted-foreground text-sm")
                    .children(scenario.switched),
                  Button(h, {
                    variant: "outline",
                    props: { type: "button" },
                    onPress: Message.Reset(),
                  }).children(scenario.reset),
                )
              : undefined,
          },
        }),
      ),
      h.p
        .class("text-muted-foreground mt-3 text-xs")
        .children(m.component_docs_demo_note({}, { locale })),
    );
  },
});

export const mountPreview = (props: { locale: "en" | "fr" }) =>
  makeHtmlPreviewMount(Preview, props);
