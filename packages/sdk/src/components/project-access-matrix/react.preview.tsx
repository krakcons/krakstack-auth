import { ProjectAccessMatrix } from "./react.js";
import { matrixExample } from "./index.preview.js";

export const Preview = ({ locale }: { locale: "en" | "fr" }) => (
  <ProjectAccessMatrix {...matrixExample(locale)} />
);
