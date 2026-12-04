import type { FormReact } from "@lucas-barake/effect-form-react";
import { TextField } from "@krak-stack/registry/effect-form";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { passwordRecoveryClass } from "./classes.js";
import { canRequestPasswordRecovery, passwordRecovery } from "./index.js";
import type { PasswordFieldProps } from "./schema.js";

type TextFieldOptions = ComponentProps<typeof TextField>["props"];

export type PasswordFieldOptions = Omit<
  TextFieldOptions,
  "type" | "autoComplete" | "label" | "disabled" | "required"
> &
  Pick<PasswordFieldProps, "disabled" | "required"> & {
    label:
      PasswordFieldProps["label"] | Exclude<TextFieldOptions["label"], string>;
  } & (
    | {
        autoComplete: Extract<
          PasswordFieldProps["autoComplete"],
          "current-password"
        >;
        recovery?: NonNullable<PasswordFieldProps["recovery"]> & {
          onClick: () => void;
        };
      }
    | {
        autoComplete: Extract<
          PasswordFieldProps["autoComplete"],
          "new-password"
        >;
        recovery?: never;
      }
  );

export const PasswordField: FormReact.FieldComponent<
  string,
  PasswordFieldOptions
> = ({ field, props }) => {
  const { recovery: recoveryOptions, children, ...inputProps } = props;
  const recovery = passwordRecovery(props.autoComplete, recoveryOptions);

  return (
    <TextField
      field={field}
      props={{
        ...inputProps,
        type: "password",
        children: (
          <>
            {children}
            {recovery ? (
              <Button
                type="button"
                variant="link"
                className={passwordRecoveryClass}
                onClick={recovery.onClick}
                disabled={
                  !canRequestPasswordRecovery(
                    props.autoComplete,
                    recovery,
                    props.disabled,
                  )
                }
              >
                {recovery.label}
              </Button>
            ) : null}
          </>
        ),
      }}
    />
  );
};
