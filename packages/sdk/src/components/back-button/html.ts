import { Button, buttonVariants } from "@/components/effectcn/button";
import type { Html } from "effect/ui/html";
import { ArrowLeft } from "@krak-stack/registry/lucide-effect";
import { backButtonClass } from "./classes.js";
import type { BackButtonActionProps, BackButtonProps } from "./schema.js";

export const BackButton = <Msg>(
  h: Html.H<Msg>,
  props:
    | (BackButtonProps & { href: string })
    | (BackButtonActionProps & { onPress: Msg }),
) => {
  const icon = ArrowLeft(h, { size: 16 });
  return "href" in props
    ? h.a
        .attr("href", props.href)
        .class(buttonVariants({ variant: "link", class: backButtonClass }))
        .children(icon, props.label)
    : Button(h, {
        variant: "link",
        class: backButtonClass,
        props: { type: "button", disabled: props.disabled },
        onPress: props.onPress,
      }).children(icon, props.label);
};
