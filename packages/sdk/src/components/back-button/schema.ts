import { Schema } from "effect";

export const BackButtonPropsSchema = Schema.Struct({
  label: Schema.String,
}).annotate({ identifier: "BackButtonProps" });

export const BackButtonActionPropsSchema = Schema.Struct({
  ...BackButtonPropsSchema.fields,
  disabled: Schema.optional(Schema.Boolean),
}).annotate({ identifier: "BackButtonActionProps" });

export type BackButtonProps = typeof BackButtonPropsSchema.Type;
export type BackButtonActionProps = typeof BackButtonActionPropsSchema.Type;
