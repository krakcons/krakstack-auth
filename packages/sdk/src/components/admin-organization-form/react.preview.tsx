import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { AdminOrganizationForm } from "./react.js";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { m } from "@/paraglide/messages";

const OrganizationFormDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        {m.component_docs_demo_open_form()}
      </Button>
      {open && (
        <AdminOrganizationForm
          onClose={() => setOpen(false)}
          onSaved={() => setOpen(false)}
        />
      )}
    </>
  );
};

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview locale={locale} signedIn>
    <OrganizationFormDemo />
  </AuthPreview>
);
