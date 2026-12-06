import { useState } from "react";
import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { OrganizationCreateForm } from "../organization-create-form/react.js";
import { organizationFormPreview } from "./index.preview.js";
import { OrganizationProfileForm } from "./react.js";

export const OrganizationFormPreview = ({
  locale,
  mode,
}: AuthPreviewProps & { mode: "create" | "profile" }) => {
  const [demo] = useState(() => organizationFormPreview(locale, mode));
  const [saved, setSaved] = useState<string>();
  const onSaved = ({ name }: { name: string }) => setSaved(name);
  return <>
    {mode === "create"
      ? <OrganizationCreateForm {...demo.createProps} onSaved={onSaved} />
      : <OrganizationProfileForm {...demo.profileProps} onSaved={onSaved} />}
    {saved && <p role="status">{saved}</p>}
  </>;
};

export const Preview = (props: AuthPreviewProps) => (
  <OrganizationFormPreview {...props} mode="profile" />
);
