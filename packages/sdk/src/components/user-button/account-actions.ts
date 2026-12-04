import { Data, Effect, Schema } from "effect";
import { ExtraUploadedAsset } from "../../extra/schema.js";
import { authHttpClient } from "../auth-client-api.js";
import { assetPath } from "../utils.js";
import { userMetadataFromForm, userPrimaryContactEmail } from "./index.js";
import type { UserFormType } from "./schema.js";

export class UserAccountActionError extends Data.TaggedError("UserAccountActionError")<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

export const saveUserProfile = (
  values: UserFormType,
  email: string,
  labels: { invalid: string; upload: string },
  baseUrl?: string,
) =>
  Effect.gen(function* () {
    const metadata = yield* Effect.try({
      try: () =>
        userMetadataFromForm({
          ...values,
          emails: [userPrimaryContactEmail(email), ...values.emails],
        }),
      catch: () => new UserAccountActionError({ message: labels.invalid }),
    });
    const name = values.name.trim();
    const client = yield* authHttpClient(baseUrl);
    let image = Schema.is(Schema.String)(values.image) ? assetPath(values.image) : null;
    if (values.image instanceof File) {
      const payload = new FormData();
      payload.append("file", values.image);
      const uploaded = yield* client.authExtra.uploadUserImage({ payload }).pipe(
        Effect.flatMap(Schema.decodeUnknownEffect(ExtraUploadedAsset)),
        Effect.mapError(() => new UserAccountActionError({ message: labels.upload })),
      );
      image = assetPath(uploaded.url);
    }
    yield* client.auth.updateUser({ payload: { name, image: image?.trim() ?? "", metadata } });
  });

export const changeUserPassword = (
  currentPassword: string,
  newPassword: string,
  baseUrl?: string,
) =>
  authHttpClient(baseUrl).pipe(
    Effect.flatMap((client) =>
      client.auth.changePassword({ payload: { currentPassword, newPassword } }),
    ),
  );

export const setUserPassword = (newPassword: string, baseUrl?: string) =>
  authHttpClient(baseUrl).pipe(
    Effect.flatMap((client) => client.authExtra.setPassword({ payload: { newPassword } })),
  );

export const revokeUserAccount = (
  account: { providerId: string; accountId: string },
  password: string | undefined,
  baseUrl?: string,
  labels?: { verify: string; revoke: string },
) =>
  Effect.gen(function* () {
    const client = yield* authHttpClient(baseUrl);
    if (password !== undefined) {
      yield* client.authExtra.verifyPassword({ payload: { password } }).pipe(
        Effect.mapError(
          (cause) =>
            new UserAccountActionError({
              message: cause instanceof Error ? cause.message : (labels?.verify ?? ""),
              cause,
            }),
        ),
      );
    }
    const { providerId, accountId } = account;
    yield* client.auth.unlinkAccount({ payload: { providerId, accountId } }).pipe(
      Effect.mapError(
        (cause) =>
          new UserAccountActionError({
            message: cause instanceof Error ? cause.message : (labels?.revoke ?? ""),
            cause,
          }),
      ),
    );
  });

export const linkUserGoogle = (callbackURL: string, baseUrl?: string) =>
  authHttpClient(baseUrl).pipe(
    Effect.flatMap((client) =>
      client.auth.linkSocial({ payload: { provider: "google", callbackURL } }),
    ),
  );

export const enableUserTotp = (password: string | undefined, baseUrl?: string) =>
  authHttpClient(baseUrl).pipe(
    Effect.flatMap((client) =>
      client.auth.twoFactorEnable({ payload: password === undefined ? {} : { password } }),
    ),
  );

export const disableUserTotp = (password: string | undefined, baseUrl?: string) =>
  authHttpClient(baseUrl).pipe(
    Effect.flatMap((client) =>
      client.auth.twoFactorDisable({ payload: password === undefined ? {} : { password } }),
    ),
  );

export const verifyUserTotp = (code: string, baseUrl?: string) =>
  authHttpClient(baseUrl).pipe(
    Effect.flatMap((client) => client.auth.twoFactorVerifyTotp({ payload: { code: code.trim() } })),
  );
