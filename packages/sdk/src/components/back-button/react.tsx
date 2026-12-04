import { ArrowLeft } from "lucide-react";
import type { ReactElement } from "react";
import { Button } from "@/components/ui/button";
import { backButtonLayout } from "./classes.js";
import type { BackButtonActionProps, BackButtonProps } from "./schema.js";

type Props =
  | (BackButtonProps & { link: ReactElement })
  | (BackButtonActionProps & { onClick: () => void });

export const BackButton = (props: Props) => (
  <Button
    variant="link"
    className={`h-auto ${backButtonLayout}`}
    {...("link" in props
      ? { render: props.link, nativeButton: false }
      : {
          type: "button" as const,
          onClick: props.onClick,
          disabled: props.disabled,
        })}
  >
    <ArrowLeft aria-hidden="true" />
    {props.label}
  </Button>
);
