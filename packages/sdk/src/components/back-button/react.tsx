import { ArrowLeft } from "lucide-react";
import type { ReactElement } from "react";
import { Button } from "@/components/ui/button";
import { backButtonLayout } from "./index.js";

type Props = { label: string } & (
  | { link: ReactElement }
  | { onClick: () => void; disabled?: boolean }
);

export const BackButton = (props: Props) => (
  <Button
    variant="link"
    className={`h-auto ${backButtonLayout}`}
    {...("link" in props
      ? { render: props.link, nativeButton: false }
      : { type: "button" as const, onClick: props.onClick, disabled: props.disabled })}
  >
    <ArrowLeft aria-hidden="true" />
    {props.label}
  </Button>
);
