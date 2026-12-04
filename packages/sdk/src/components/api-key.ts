import { Option, Schema } from "effect";

const decodeUrl = Schema.decodeUnknownOption(Schema.URLFromString);

export const decodeApiKeyReferrers = (value: string) => {
  const origins = new Set<string>();
  for (const item of value
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean)) {
    const decoded = decodeUrl(item);
    if (
      Option.isNone(decoded) ||
      !["http:", "https:"].includes(decoded.value.protocol)
    ) {
      return { invalidReferrer: item } as const;
    }
    origins.add(decoded.value.origin);
  }
  return { referrers: Array.from(origins) } as const;
};

export const parseApiKeyReferrers = (value: string, errorMessage: string) => {
  const result = decodeApiKeyReferrers(value);
  if (result.invalidReferrer !== undefined) {
    throw new Error(
      errorMessage.replace("{referrer}", () => result.invalidReferrer),
    );
  }
  return result.referrers;
};

const Metadata = Schema.Record(Schema.String, Schema.Unknown);
const MetadataInput = Schema.Union([Metadata, Schema.fromJsonString(Metadata)]);
const Referrers = Schema.Array(Schema.String);
export const apiKeyMetadata = (
  metadata: typeof Schema.Unknown.Type,
): typeof Metadata.Type =>
  Option.getOrElse(
    Schema.decodeUnknownOption(MetadataInput)(metadata),
    () => ({}),
  );
export const apiKeyReferrers = (metadata: typeof Schema.Unknown.Type) =>
  Option.getOrElse(
    Schema.decodeUnknownOption(Referrers)(
      apiKeyMetadata(metadata).allowedOrigins,
    ),
    () => [],
  );

export const apiKeyUsagePercent = (keyData: {
  rateLimitMax: number | null;
  requestCount: number;
}) =>
  keyData.rateLimitMax
    ? Math.min(
        100,
        Math.round((keyData.requestCount / keyData.rateLimitMax) * 100),
      )
    : 0;

export const formatApiKeyWindow = (
  value: number | null,
  messages: {
    none: string;
    windowDays: (count: number) => string;
    windowHours: (count: number) => string;
    windowMinutes: (count: number) => string;
    windowSeconds: (count: number) => string;
  },
) => {
  if (!value) return messages.none;
  const seconds = Math.round(value / 1000);
  if (seconds % 86400 === 0) return messages.windowDays(seconds / 86400);
  if (seconds % 3600 === 0) return messages.windowHours(seconds / 3600);
  if (seconds % 60 === 0) return messages.windowMinutes(seconds / 60);
  return messages.windowSeconds(seconds);
};
