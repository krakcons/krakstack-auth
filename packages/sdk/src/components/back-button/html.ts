import { Button } from "@krak-stack/registry/effectcn/form";
import type { Html } from "effect/ui/html";
import { ArrowLeft } from "@krak-stack/registry/lucide-effect";
import { backButtonLayout } from "./classes.js";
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
        .class(
          `${backButtonLayout} text-foreground inline-flex items-center rounded-sm text-[13px] font-medium underline decoration-transparent underline-offset-4 hover:decoration-current`,
        )
        .children(icon, props.label)
    : Button(h, {
        variant: "link",
        class: backButtonLayout,
        props: { type: "button", disabled: props.disabled },
        onPress: props.onPress,
      }).children(icon, props.label);
};
