import type { AuthPreviewProps } from "../auth-preview.fixture.js";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider";
import { AdminOrganizationForm } from "./react.js";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { organizationFormPreview } from "./index.preview.js";

const OrganizationFormDemo = ({ locale }: AuthPreviewProps) => {
  const [open, setOpen] = useState(false);
  const [demo] = useState(() => organizationFormPreview(locale));
  return (
    <>
      <Button onClick={() => setOpen(true)}>{demo.open}</Button>
      {open && (
        <AdminOrganizationForm
          {...demo.props}
          onClose={() => setOpen(false)}
          onSaved={() => setOpen(false)}
        />
      )}
    </>
  );
};

export const Preview = ({ locale }: AuthPreviewProps) => (
  <KrakstackProvider locale={locale} locales={["en", "fr"]}>
    <OrganizationFormDemo key={locale} locale={locale} />
  </KrakstackProvider>
);
