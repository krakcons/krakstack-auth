import { Schema } from "effect";

export const PasswordAutocompleteSchema = Schema.Literals([
  "current-password",
  "new-password",
]).annotate({ identifier: "PasswordAutocomplete" });

export const PasswordFieldPropsSchema = Schema.Struct({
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
}).annotate({ identifier: "PasswordFieldProps" });

export type PasswordFieldProps = typeof PasswordFieldPropsSchema.Type;

export const PasswordFieldHtmlPropsSchema = Schema.Struct({
  ...PasswordFieldPropsSchema.fields,
  name: Schema.String,
  error: Schema.optional(Schema.String),
}).annotate({ identifier: "PasswordFieldHtmlProps" });
