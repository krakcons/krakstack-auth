import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { OrganizationAccessRequiredView } from "./view.js";
import { organizationAccessScenario } from "./index.preview.js";

export const Preview = ({ locale }: AuthPreviewProps) => {
  const [switched, setSwitched] = useState(false);
  const scenario = organizationAccessScenario(locale);
  return (
    <AuthPreview
      key={String(switched)}
      locale={locale}
      signedIn={!switched}
      allowSignOut
    >
      <div className="flex justify-center">
        <OrganizationAccessRequiredView
          {...scenario.props}
          onSignedOut={() => setSwitched(true)}
          actions={
            switched ? (
              <div className="grid w-full gap-2">
                <p role="status" className="text-muted-foreground text-sm">
                  {scenario.switched}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSwitched(false)}
                >
                  {scenario.reset}
                </Button>
              </div>
            ) : null
          }
        />
      </div>
    </AuthPreview>
  );
};
