import { Html } from "effect/ui/html";
import { Field } from "effect/ui/kit";
import { Button } from "@/components/effectcn/button";
import { FieldError, FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { passwordRecoveryClass } from "./classes.js";
import {
  PasswordFieldMessage,
  canRequestPasswordRecovery,
  passwordFieldBehaviours,
  passwordFieldOptions,
  passwordRecovery,
} from "./index.js";
import type { PasswordFieldHtmlPropsSchema } from "./schema.js";

export type PasswordFieldProps = typeof PasswordFieldHtmlPropsSchema.Type;

export const PasswordField = Html.component(passwordFieldOptions).make({
  ...passwordFieldBehaviours,
  view: (h) => {
    const { autoComplete, name, label, disabled, required, error } = h.props;
    const recovery = passwordRecovery(autoComplete, h.props.recovery);
    return Field(h, {
      props: { disabled, invalid: error ? true : undefined },
      view: (field) =>
        FieldRoot(h, field).children(
          h.div.class("flex items-center justify-between gap-2").children(
            FieldLabel(h, field).children(label),
            recovery &&
              Button(h, {
                props: {
                  disabled: !canRequestPasswordRecovery(
                    autoComplete,
                    recovery,
                    field.disabled,
                  ),
                  type: "button",
                },
                onPress: PasswordFieldMessage.RecoveryPressed(),
                variant: "link",
                class: passwordRecoveryClass,
              }).children(recovery.label),
          ),
          field
            .control(h.input)
            .class(inputVariants())
            .attr("type", "password")
            .attr("name", name)
            .attr("autocomplete", autoComplete)
            .attr("required", required ? "" : undefined),
          error && FieldError(h, field)?.children(error),
        ),
    });
  },
});
