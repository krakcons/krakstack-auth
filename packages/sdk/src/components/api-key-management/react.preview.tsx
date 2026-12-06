import { useState } from "react";
import { m } from "@/paraglide/messages";
import { ApiKeyForm } from "../api-key-form/react.js";
import { ApiKeysTable } from "../api-keys-table/react.js";
import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { apiKeyPreview } from "./index.preview.js";
import { ApiKeyManagementPanel } from "./react.js";

export const ApiKeyPreview = ({ locale, example }: AuthPreviewProps & {
  example: "panel" | "table" | "form";
}) => {
  const [props] = useState(() => apiKeyPreview(locale, example));
  const [saved, setSaved] = useState(false);
  if (example === "panel") return <ApiKeyManagementPanel {...props} />;
  if (example === "table") return <ApiKeysTable {...props} />;
  return (
    <>
      <ApiKeyForm {...props} onEvent={(event) => {
        if (event._tag === "Created") setSaved(true);
      }} />
      {saved && <p role="status">{m.audit_event_api_key_created({}, { locale })}</p>}
    </>
  );
};

export const Preview = (props: AuthPreviewProps) => <ApiKeyPreview {...props} example="panel" />;
