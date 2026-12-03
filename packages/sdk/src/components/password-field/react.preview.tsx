import { Effect, Layer, Schema } from "effect";
import { Atom } from "effect/reactivity";
import { FormBuilder, FormReact } from "@lucas-barake/effect-form-react";
import { useState } from "react";
import { PasswordField } from "./react.js";
import { passwordExamples, recoveryFeedback } from "./index.preview.js";

const form = FormReact.make(
  FormBuilder.empty
    .addField("current", Schema.String)
    .addField("next", Schema.String),
  {
    runtime: Atom.runtime(Layer.empty),
    fields: { current: PasswordField, next: PasswordField },
    mode: { validation: "onSubmit" },
    onSubmit: () => Effect.void,
  },
);

export const Preview = ({ locale }: { locale: "en" | "fr" }) => {
  const [recoveryRequested, setRecoveryRequested] = useState(false);
  return (
    <form.Initialize defaultValues={{ current: "", next: "" }}>
      <div className="grid max-w-sm gap-4">
        {passwordExamples(locale).map(({ key, props }) =>
          key === "current" ? (
            <form.current
              key={key}
              {...props}
              recovery={{
                ...props.recovery,
                onClick: () => setRecoveryRequested(true),
              }}
            />
          ) : (
            <form.next key={key} {...props} />
          ),
        )}
        <p role="status">{recoveryRequested && recoveryFeedback(locale)}</p>
      </div>
    </form.Initialize>
  );
};
