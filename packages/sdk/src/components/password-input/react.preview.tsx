import { useState } from "react";
import { PasswordInput } from "./react.js";
import { passwordExamples, recoveryFeedback } from "./index.preview.js";

export const Preview = ({ locale }: { locale: "en" | "fr" }) => {
  const [recoveryRequested, setRecoveryRequested] = useState(false);
  return (
    <div className="grid max-w-sm gap-4">
      {passwordExamples(locale).map(({ key, props }) => (
        <PasswordInput
          key={key}
          {...props}
          name={key}
          onRecoveryRequested={() => setRecoveryRequested(true)}
        />
      ))}
      <p role="status">{recoveryRequested && recoveryFeedback(locale)}</p>
    </div>
  );
};
