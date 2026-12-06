import { useId, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { passwordRecoveryClass } from "./classes.js";
import { canRequestPasswordRecovery, passwordRecovery } from "./index.js";
import type { PasswordInputProps } from "./schema.js";

export type { PasswordInputProps } from "./schema.js";

export type PasswordInputReactProps = PasswordInputProps &
  Pick<ComponentProps<typeof Input>, "id" | "value" | "onChange" | "onBlur"> & {
    onRecoveryRequested?: () => void;
  };

export const PasswordInput = ({
  id,
  label,
  error,
  recovery: recoveryOptions,
  onRecoveryRequested,
  ...input
}: PasswordInputReactProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const recovery = passwordRecovery(input.autoComplete, recoveryOptions);
  return (
    <Field data-invalid={error ? true : undefined}>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
        {recovery && (
          <Button
            type="button"
            variant="link"
            className={passwordRecoveryClass}
            disabled={
              !onRecoveryRequested ||
              !canRequestPasswordRecovery(input.autoComplete, recovery, input.disabled)
            }
            onClick={onRecoveryRequested}
          >
            {recovery.label}
          </Button>
        )}
      </div>
      <Input
        {...input}
        id={inputId}
        type="password"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
};
