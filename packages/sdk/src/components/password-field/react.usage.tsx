import { FormBuilder, FormReact } from "@lucas-barake/effect-form-react";
import { PasswordField } from "@krak-stack/auth/password-field/react";
import { Effect, Layer, Schema } from "effect";
import { Atom } from "effect/reactivity";

const form = FormReact.make(
  FormBuilder.empty.addField("password", Schema.String),
  {
    fields: { password: PasswordField },
    runtime: Atom.runtime(Layer.empty),
    mode: { validation: "onSubmit" },
    onSubmit: () => Effect.void,
  },
);

export const PasswordInput = ({ label }: { label: string }) => (
  <form.Initialize defaultValues={{ password: "" }}>
    <form.password autoComplete="new-password" label={label} required />
  </form.Initialize>
);
