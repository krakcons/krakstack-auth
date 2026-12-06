import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Fragment, useId, type ComponentProps } from "react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { authCodeLength, type AuthCodeInputProps } from "./schema.js";

export type { AuthCodeInputProps } from "./schema.js";

const groupLength = authCodeLength / 2;

export type AuthCodeInputReactProps = AuthCodeInputProps &
  Pick<ComponentProps<typeof InputOTP>, "id" | "value" | "onChange" | "onBlur">;

export const AuthCodeInput = ({
  id,
  name,
  label,
  required = true,
  error,
  ...input
}: AuthCodeInputReactProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const invalid = Boolean(error);
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <InputOTP
        {...input}
        id={inputId}
        name={name}
        minLength={authCodeLength}
        maxLength={authCodeLength}
        autoComplete="one-time-code"
        inputMode="numeric"
        pattern={REGEXP_ONLY_DIGITS}
        required={required}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${inputId}-error` : undefined}
      >
        {[0, groupLength].map((start) => (
          <Fragment key={start}>
            {start > 0 && <InputOTPSeparator aria-hidden="true" />}
            <InputOTPGroup>
              {Array.from({ length: groupLength }, (_, offset) => (
                <InputOTPSlot
                  key={start + offset}
                  index={start + offset}
                  aria-invalid={invalid}
                />
              ))}
            </InputOTPGroup>
          </Fragment>
        ))}
      </InputOTP>
      {error && <FieldError id={`${inputId}-error`}>{error}</FieldError>}
    </Field>
  );
};
