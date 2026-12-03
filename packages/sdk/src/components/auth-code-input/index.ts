import { Redacted, Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import { AuthCodeInputPropsSchema } from "./schema.js";

const Code = Schema.Redacted(Schema.String, { disallowJsonEncode: true });

export const AuthCodeInputMessage = UiSchema.TaggedEnum({
  Edited: { value: Code },
}).annotate({ identifier: "AuthCodeInputMessage" });

export const authCodeInputOptions = {
  name: "AuthCodeInput",
  props: AuthCodeInputPropsSchema,
  // Kit controls focus and editing; this supplies its required value so a
  // parent can use the input with a native form without managing each edit.
  model: Code,
  message: AuthCodeInputMessage,
  restore: false,
} as const;

const update: (
  context: Component.Update<
    typeof Code.Type,
    typeof AuthCodeInputMessage.Type,
    never,
    typeof AuthCodeInputPropsSchema.Type
  >,
  message: typeof AuthCodeInputMessage.Type,
) => typeof Code.Type = Component.define(authCodeInputOptions).update({
  Edited: (_, { value }) => value,
});

export const authCodeInputBehaviours = {
  init: () => Redacted.make(""),
  update,
};
