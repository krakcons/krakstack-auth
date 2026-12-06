import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider";
import { AdminOrganizationForm } from "./react.js";
import { useState } from "react";
import { organizationFormPreview } from "./index.preview.js";

const OrganizationFormDemo = ({ locale }: AuthPreviewProps) => {
  const [demo] = useState(() => organizationFormPreview(locale));
  const [saved, setSaved] = useState<string>();
  return (
    <>
      <AdminOrganizationForm
        {...demo.props}
        onClose={() => {}}
        onSaved={({ name }) => setSaved(name)}
      />
      {saved && <p role="status">{saved}</p>}
    </>
  );
};

export const Preview = ({ locale }: AuthPreviewProps) => (
  <KrakstackProvider locale={locale} locales={["en", "fr"]}>
    <OrganizationFormDemo key={locale} locale={locale} />
  </KrakstackProvider>
);
