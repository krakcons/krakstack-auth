// Adapted from https://www.effectcn.com/r/otp-field.json for Effect 4.2.
import type { Component } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { InputElement, OTPField } from "effect/ui/kit";
import { cn } from "@/lib/utils";

type OTPFieldParts = Component.Headless.Parts<typeof OTPField>;

interface ClassOption {
  readonly class?: string;
}

export const OTPFieldRoot = <Msg>(
  h: Html.H<Msg>,
  otpField: OTPFieldParts,
  options: ClassOption & {
    readonly element?: ReturnType<Html.H<Msg>["div"]["attr"]>;
  } = {},
) =>
  otpField.root(
    (options.element ?? h.div).class(
      cn("flex items-center gap-2", options.class),
    ),
  );

export const OTPFieldGroup = <Msg>(h: Html.H<Msg>, options: ClassOption = {}) =>
  h.div.class(cn("flex items-center gap-2", options.class));

export const OTPFieldInput = <Msg>(
  h: Html.H<Msg>,
  otpField: OTPFieldParts,
  options: ClassOption & {
    readonly index: number;
    readonly element?: InputElement<Msg>;
  },
) =>
  otpField.input({
    element: (options.element ?? h.input).class(
      cn(
        "border-input bg-background text-foreground caret-foreground h-10 w-9 rounded-md border p-0 text-center text-base font-medium tabular-nums shadow-sm outline-none",
        "focus:border-ring focus:ring-ring/20 transition-[border-color,box-shadow] duration-150 focus:ring-3",
        "aria-invalid:border-destructive aria-invalid:focus:ring-destructive/20",
        "data-[readonly]:bg-muted data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
        options.class,
      ),
    ),
    index: options.index,
  });

export const OTPFieldSeparator = <Msg>(h: Html.H<Msg>) =>
  h.span.class("h-0.5 w-3 rounded-full bg-input").attr("aria-hidden", "true");
