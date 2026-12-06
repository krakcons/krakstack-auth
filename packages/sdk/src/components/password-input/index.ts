import { Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import {
  PasswordInputPropsSchema,
  type PasswordInputBaseProps,
} from "./schema.js";

export const passwordRecovery = <Recovery>(
  autoComplete: PasswordInputBaseProps["autoComplete"],
  recovery: Recovery | undefined,
) => (autoComplete === "current-password" ? recovery : undefined);

export const PasswordInputMessage = UiSchema.TaggedEnum({
  RecoveryPressed: {},
}).annotate({ identifier: "PasswordInputMessage" });

export const PasswordInputEvent = UiSchema.TaggedEnum({
  RecoveryRequested: {},
}).annotate({ identifier: "PasswordInputEvent" });

export const canRequestPasswordRecovery = (
  autoComplete: PasswordInputBaseProps["autoComplete"],
  recovery: PasswordInputBaseProps["recovery"],
  fieldDisabled = false,
) => {
  const action = passwordRecovery(autoComplete, recovery);
  return !fieldDisabled && action !== undefined && !action.disabled;
};

export const passwordInputOptions = {
  name: "PasswordInput",
  props: PasswordInputPropsSchema,
  model: Schema.Null,
  message: PasswordInputMessage,
  events: PasswordInputEvent,
  restore: false,
} as const;

const update: (
  context: Component.Update<
    null,
    typeof PasswordInputMessage.Type,
    typeof PasswordInputEvent.Type,
    typeof PasswordInputPropsSchema.Type
  >,
  message: typeof PasswordInputMessage.Type,
) => null | Component.Step<
  null,
  typeof PasswordInputMessage.Type,
  typeof PasswordInputEvent.Type,
  never
> = Component.define(passwordInputOptions).update({
  RecoveryPressed: ($) =>
    canRequestPasswordRecovery(
      $.props.autoComplete,
      $.props.recovery,
      $.props.disabled,
    )
      ? $.emit(PasswordInputEvent.RecoveryRequested())
      : $.model,
});

export const passwordInputBehaviours = {
  init: () => null,
  update,
};
