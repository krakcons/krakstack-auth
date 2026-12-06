import { Schema } from "effect";

export const PasswordAutocompleteSchema = Schema.Literals([
  "current-password",
  "new-password",
]).annotate({ identifier: "PasswordAutocomplete" });

export const PasswordInputBasePropsSchema = Schema.Struct({
  autoComplete: PasswordAutocompleteSchema,
  label: Schema.String,
  disabled: Schema.optional(Schema.Boolean),
  required: Schema.optional(Schema.Boolean),
  recovery: Schema.optional(
    Schema.Struct({
      label: Schema.String,
      disabled: Schema.optional(Schema.Boolean),
    }),
  ),
}).annotate({ identifier: "PasswordInputBaseProps" });

export type PasswordInputBaseProps = typeof PasswordInputBasePropsSchema.Type;

export const PasswordInputPropsSchema = Schema.Struct({
  ...PasswordInputBasePropsSchema.fields,
  name: Schema.String,
  error: Schema.optional(Schema.String),
}).annotate({ identifier: "PasswordInputProps" });

export type PasswordInputProps = typeof PasswordInputPropsSchema.Type;
