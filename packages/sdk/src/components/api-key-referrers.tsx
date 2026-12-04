import type { Schema } from "effect";
import { Badge } from "@/components/ui/badge";
import { apiKeyMetadata, apiKeyReferrers } from "./api-key.js";
export { apiKeyReferrers } from "./api-key.js";

export const withApiKeyReferrers = (
  metadata: typeof Schema.Unknown.Type,
  referrers: ReadonlyArray<string>,
) => ({
  ...apiKeyMetadata(metadata),
  allowedOrigins: Array.from(referrers),
});

export const ApiKeyReferrers = ({
  metadata,
  unrestrictedLabel,
}: {
  metadata: unknown;
  unrestrictedLabel: string;
}) => {
  const referrers = apiKeyReferrers(metadata);
  if (referrers.length === 0) {
    return (
      <span className="text-muted-foreground text-sm">{unrestrictedLabel}</span>
    );
  }

  return (
    <div className="flex max-w-sm flex-wrap gap-1.5">
      {referrers.map((referrer) => (
        <Badge key={referrer} variant="secondary">
          {referrer}
        </Badge>
      ))}
    </div>
  );
};
