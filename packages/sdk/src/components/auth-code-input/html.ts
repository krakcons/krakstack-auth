import {
  FieldError,
  FieldLabel,
  FieldRoot,
} from "@krak-stack/registry/effectcn/form";
import { Html } from "effect/ui/html";
import { Field, OTPField } from "effect/ui/kit";
import {
  OTPFieldGroup,
  OTPFieldInput,
  OTPFieldRoot,
  OTPFieldSeparator,
} from "./effectcn-otp-field.js";
import {
  AuthCodeInputMessage,
  authCodeInputBehaviours,
  authCodeInputOptions,
} from "./index.js";
import { authCodeLength } from "./schema.js";

export type { AuthCodeInputProps } from "./schema.js";

export const AuthCodeInput = Html.component(authCodeInputOptions).make({
  ...authCodeInputBehaviours,
  view: (h, value) => {
    const { name, label, error, required = true } = h.props;
    const id = h.id("code");
    return Field(h, {
      props: { id, invalid: Boolean(error) },
      view: (field) =>
        FieldRoot(h, field).children(
          FieldLabel(h, field).attr("id", h.id("label")).children(label),
          OTPField(h, {
            props: {
              id,
              name,
              required,
              value,
              length: authCodeLength,
              validationType: "numeric",
              disabled: field.disabled,
            },
            onEmit: (event) =>
              event._tag === "Updated"
                ? AuthCodeInputMessage.Edited({ value: event.value })
                : undefined,
            view: (otp) => {
              const group = (start: number) =>
                OTPFieldGroup(h, { class: "gap-1" }).children(
                  Array.from({ length: authCodeLength / 2 }, (_, offset) =>
                    OTPFieldInput(h, otp, {
                      index: start + offset,
                      element: field.member(h.input),
                    }),
                  ),
                );
              return OTPFieldRoot(h, otp, {
                class: "gap-1",
                element: field
                  .focusWithin(h.div)
                  .attr("aria-labelledby", h.id("label")),
              }).children(
                group(0),
                OTPFieldSeparator(h),
                group(authCodeLength / 2),
              );
            },
          }),
          error && FieldError(h, field)?.children(error),
        ),
    });
  },
});
