import { authCodeExamples } from "./index.preview.js";
import { AuthCodeInput } from "./react.js";

export const Preview = ({ locale }: { locale: "en" | "fr" }) => (
  <div className="grid gap-4">
    {authCodeExamples(locale).map(({ key, props }) => (
      <AuthCodeInput key={key} {...props} />
    ))}
  </div>
);
