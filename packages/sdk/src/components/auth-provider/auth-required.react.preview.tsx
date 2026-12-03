import { AuthPreview, type AuthPreviewProps } from "../auth-preview.fixture.js";
import { KrakstackAuthRequired } from "./react.js";
import { useKrakstackAuthProjectConfig } from "./react.js";
import { m } from "@/paraglide/messages";

const ProviderStatus = ({ locale }: AuthPreviewProps) => {
  const config = useKrakstackAuthProjectConfig();
  return (
    <p role="status">
      {config?.name ?? m.component_docs_loading({}, { locale })}
    </p>
  );
};

export const Preview = ({ locale }: AuthPreviewProps) => (
  <AuthPreview locale={locale}>
    <KrakstackAuthRequired>
      <ProviderStatus locale={locale} />
    </KrakstackAuthRequired>
  </AuthPreview>
);
