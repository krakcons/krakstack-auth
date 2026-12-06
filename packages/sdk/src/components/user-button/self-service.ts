import { Schema } from "effect";
import type { GetSessionResponse } from "../../auth/schema.js";
import type { AuthProviderSharedState } from "../auth-provider/index.js";
import { userButtonCapabilities, userButtonIdentity } from "./index.js";
import { UserButtonPropsSchema } from "./schema.js";

export const SelfServicePropsSchema = Schema.Struct({
  baseUrl: UserButtonPropsSchema.fields.baseUrl,
  locale: UserButtonPropsSchema.fields.locale,
  messages: UserButtonPropsSchema.fields.messages,
}).annotate({ identifier: "UserSelfServiceProps" });

export type SelfServiceProps = typeof SelfServicePropsSchema.Type;

export const selfServiceProvider = (props: SelfServiceProps, auth?: AuthProviderSharedState) =>
  auth &&
  auth.enabled !== false &&
  auth.loadSession !== false &&
  (props.baseUrl === undefined || props.baseUrl === auth.baseUrl)
    ? auth
    : undefined;

export const selfServiceIdentity = (session: GetSessionResponse, baseUrl?: string) => {
  if (!session || !userButtonCapabilities(session).canManageUserSettings) return null;
  const { displayEmail, displayImage, displayName } = userButtonIdentity(session.user, baseUrl);
  return {
    key: `${baseUrl ?? ""}:${session.user.id}`,
    userId: session.user.id,
    email: displayEmail,
    image: displayImage,
    name: displayName,
    metadata: session.user.metadata,
    twoFactorEnabled: session.user.twoFactorEnabled ?? false,
  };
};
