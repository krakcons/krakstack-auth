import { Button } from "@krak-stack/registry/effectcn/form";
import { Plus, Trash2 } from "@krak-stack/registry/lucide-effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { contactMethodsClasses as classes } from "./classes.js";

export const ContactMethodsSection = <Msg>(
  h: Html.H<Msg>,
  options: {
    title: string;
    description?: string;
    localeControl?: View.Content<Msg, never>;
  },
  ...children: View.Children<Msg, never>
) =>
  h.section
    .class(classes.section)
    .children(
      h.div
        .class(classes.header)
        .children(
          h.div
            .class(classes.heading)
            .children(
              h.h3.class(classes.title).children(options.title),
              options.description &&
                h.p.class(classes.description).children(options.description),
            ),
          options.localeControl,
        ),
      ...children,
    );

export const ContactMethodsGroup = <Msg>(
  h: Html.H<Msg>,
  title: string | undefined,
  ...children: View.Children<Msg, never>
) =>
  h.div
    .class(classes.group)
    .children(
      title && h.h4.class(classes.groupTitle).children(title),
      ...children,
    );

export const ContactMethodRow = <Msg>(
  h: Html.H<Msg>,
  options: {
    key: string;
    removeLabel: string;
    remove: Msg;
    disabled?: boolean;
  },
  ...children: View.Children<Msg, never>
) =>
  h.div
    .key(options.key)
    .class(classes.row)
    .children(
      ...children,
      Button(h, {
        variant: "ghost",
        size: "icon",
        class: classes.remove,
        props: { type: "button", disabled: options.disabled },
        onPress: options.remove,
      })
        .attr("aria-label", options.removeLabel)
        .children(Trash2(h, { size: 16 })),
    );

export const AddContactMethod = <Msg>(
  h: Html.H<Msg>,
  options: { label: string; add: Msg; disabled?: boolean },
) =>
  Button(h, {
    variant: "outline",
    size: "sm",
    class: classes.add,
    props: { type: "button", disabled: options.disabled },
    onPress: options.add,
  }).children(Plus(h, { size: 16 }), options.label);
