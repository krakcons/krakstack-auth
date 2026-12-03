import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import {
  passwordResetExamples,
  passwordResetPreviewLayer,
  passwordResetPreviewLayout,
} from "./index.preview.js";
import { makePasswordResetModel, PasswordResetForm } from "./react-form.js";

const demoModel = makePasswordResetModel(passwordResetPreviewLayer);

export const Preview = ({ locale }: AuthPreviewProps) => (
  <div className={passwordResetPreviewLayout}>
    {passwordResetExamples(locale).map(({ key, props }) => (
      <PasswordResetForm key={key} {...props} component={demoModel} />
    ))}
  </div>
);
