import { Effect, Redacted, Schema } from "effect";
import { authHttpClient } from "../auth-client-api.js";
import { ExtraUploadedAsset } from "../../extra/schema.js";
import { assetPath } from "../utils.js";
import type { OrganizationProfileImageDraft } from "./schema.js";

export const uploadProfileImages = Effect.fn("auth/uploadOrganizationProfileImages")(function* (
  authExtra: Effect.Success<ReturnType<typeof authHttpClient>>["authExtra"],
  metadata: Readonly<Record<string, typeof Schema.Json.Type>>,
  images: typeof OrganizationProfileImageDraft.Type | undefined,
) {
  if (!images) return metadata;
  const translations = yield* Schema.decodeUnknownEffect(
    Schema.Array(Schema.Record(Schema.String, Schema.Json)),
  )(metadata.translations);
  const upload = (file: typeof OrganizationProfileImageDraft.Type.enLogo) =>
    file === null
      ? Effect.succeed(null)
      : !file
        ? Effect.succeed(undefined)
        : Effect.gen(function* () {
            const payload = new FormData();
            payload.append("file", Redacted.value(file));
            const { url } = yield* authExtra
              .uploadUserImage({ payload })
              .pipe(Effect.flatMap(Schema.decodeUnknownEffect(ExtraUploadedAsset)));
            return assetPath(url);
          });
  return {
    ...metadata,
    translations: yield* Effect.forEach(translations, (translation) =>
      Effect.gen(function* () {
        const language = translation.locale === "fr" ? "fr" : "en";
        const logo = yield* upload(images[`${language}Logo`]);
        const icon = yield* upload(images[`${language}Icon`]);
        return {
          ...translation,
          ...(logo === undefined ? {} : { logo }),
          ...(icon === undefined ? {} : { icon }),
        };
      }),
    ),
  };
});
