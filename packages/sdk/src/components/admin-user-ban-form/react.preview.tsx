import { useState } from "react";
import { m } from "@/paraglide/messages";
import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { banFormPreview } from "./index.preview.js";
import { AdminUserBanForm } from "./react.js";
import { adminUserBanFormLabels } from "./index.js";
import { emailDescription } from "../email-description.js";

export const Preview = ({ locale }: AuthPreviewProps) => {
  const [props] = useState(() => banFormPreview(locale));
  const [version, reset] = useState(0);
  const copy = adminUserBanFormLabels(locale)[props.action];
  const close = () => reset((value) => value + 1);
  return (
    <>
      <p className="mb-4 text-sm">
        {emailDescription(copy.description, props.user.email, props.user.name)}
      </p>
      <AdminUserBanForm
        key={version}
        {...props}
        onClose={close}
        onSaved={close}
      />
      <p className="text-muted-foreground mt-3 text-xs">
        {m.component_docs_demo_note({}, { locale })}
      </p>
    </>
  );
};
