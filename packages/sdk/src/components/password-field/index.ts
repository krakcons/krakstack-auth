import { Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import {
  PasswordFieldHtmlPropsSchema,
  type PasswordFieldProps,
} from "./schema.js";

export const passwordRecovery = <Recovery>(
  autoComplete: PasswordFieldProps["autoComplete"],
  recovery: Recovery | undefined,
) => (autoComplete === "current-password" ? recovery : undefined);

export const PasswordFieldMessage = UiSchema.TaggedEnum({
  RecoveryPressed: {},
}).annotate({ identifier: "PasswordFieldMessage" });

export const PasswordFieldEvent = UiSchema.TaggedEnum({
  RecoveryRequested: {},
}).annotate({ identifier: "PasswordFieldEvent" });

export const canRequestPasswordRecovery = (
  autoComplete: PasswordFieldProps["autoComplete"],
  recovery: PasswordFieldProps["recovery"],
  fieldDisabled = false,
) => {
  const action = passwordRecovery(autoComplete, recovery);
  return !fieldDisabled && action !== undefined && !action.disabled;
};

export const passwordFieldOptions = {
  name: "PasswordField",
  props: PasswordFieldHtmlPropsSchema,
  model: Schema.Null,
  message: PasswordFieldMessage,
  events: PasswordFieldEvent,
  restore: false,
} as const;

const update: (
  context: Component.Update<
    null,
    typeof PasswordFieldMessage.Type,
    typeof PasswordFieldEvent.Type,
    typeof PasswordFieldHtmlPropsSchema.Type
  >,
  message: typeof PasswordFieldMessage.Type,
) => null | Component.Step<
  null,
  typeof PasswordFieldMessage.Type,
  typeof PasswordFieldEvent.Type,
  never
> = Component.define(passwordFieldOptions).update({
  RecoveryPressed: ($) =>
    canRequestPasswordRecovery(
      $.props.autoComplete,
      $.props.recovery,
      $.props.disabled,
    )
      ? $.emit(PasswordFieldEvent.RecoveryRequested())
      : $.model,
});

export const passwordFieldBehaviours = {
  init: () => null,
  update,
};
