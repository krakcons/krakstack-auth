import { betterAuth, type BetterAuthOptions } from "better-auth";
import type { GenericEndpointContext } from "@better-auth/core";
import { tryGetCurrentAuthEndpointContext } from "@better-auth/core/context";
import {
  admin,
  anonymous,
  emailOTP,
  jwt,
  lastLoginMethod,
  openAPI,
  organization,
  twoFactor,
} from "better-auth/plugins";
import { oauthProvider } from "@better-auth/oauth-provider";
import { apiKey } from "@better-auth/api-key";
import { APIError } from "@better-auth/core/error";
import { organizationSso } from "./sso";
import { SsoSessionContext, ssoIdpOrigins } from "./sso/schema";
import { isAPIError } from "better-auth/api";
import { Data, Effect, Option, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { IdRow, OrganizationRow, RoleRow, UserRow } from "@/db/schema";
import { coreSqlFields, withSqlNames } from "./database-schema";
import { nativeSessionTracing } from "./native-session-tracing";
import {
  UserLocale,
  UserMetadata,
  UserMetadataStandard,
} from "@krak-stack/auth/schema";
import { LocaleContext } from "@/lib/localization";

import {
  allowedHostsForRequest,
  authDomainContextForRequest,
  hostFromRequest,
  parseCsv,
  trustedOriginsForRequest,
} from "@/services/domains";
import {
  sendResetPasswordEmail,
  sendEmailVerificationOtpEmail,
  sendTwoFactorOtpEmail,
} from "@/services/auth/email.server";
import { organizationImpersonation } from "@/services/auth/plugins/organization-impersonation";
import { mcpRegistration } from "@/services/auth/plugins/mcp-registration";
import { resolveProjectMcp } from "@/services/project-mcp/runtime";
import { mergeOrganizationMetadata } from "@/services/auth/organization-metadata";
import { organizationAuthRoles } from "@/services/auth/organization-access";
import { databasePool, runWithDatabase } from "@/services/database";
import { connectProjectSession } from "@/services/projects/connections";
import {
  makeNativeAudit,
  markNativeAuthMutation,
  markNativeSessionRevocation,
} from "./audit-hooks";
import { nativeAuditRuntime } from "@/services/audit/layer.server";
import { accountDeletionRuntime } from "@/services/account-deletion/runtime.server";
import { prepareNativeDeletion } from "@/services/account-deletion/hooks";
import { AccountDeletions } from "@/services/account-deletion";
import {
  AuthenticationActivityProject,
  OAuthAuthorizationActivity,
  OAuthAuthorizationSession,
} from "@/services/authentication-activity/schema";
import { trackActiveUser } from "@/services/authentication-activity/active-user";
import {
  assertDeletionEnabled,
  deletionEnabled,
  onDeleteUser,
  onDeleteOrganization,
} from "./deletion";

class PersonalOrganizationProvisionError extends Data.TaggedError(
  "PersonalOrganizationProvisionError",
)<{
  readonly cause: unknown;
}> {}

const isDev = process.env.NODE_ENV === "development";

const validAudiences = parseCsv(process.env.BETTER_AUTH_VALID_AUDIENCES);
const apiKeyRateLimit = {
  enabled: true,
  timeWindow: 1000 * 60 * 60 * 24,
  maxRequests: 1000,
};
const UserMetadataWrite = Schema.UndefinedOr(
  Schema.NullOr(UserMetadata),
).annotate({ identifier: "UserMetadataWrite" });

export const validateUserMetadataWrite = (
  metadata: typeof Schema.Unknown.Type,
) =>
  Schema.decodeUnknownEffect(UserMetadataWrite, {
    onExcessProperty: "error",
  })(metadata).pipe(
    Effect.asVoid,
    Effect.mapError(
      () =>
        new APIError("BAD_REQUEST", {
          message: "Invalid user contact metadata",
        }),
    ),
  );

export const validateUserLocaleWrite = (locale: typeof Schema.Unknown.Type) =>
  Schema.decodeUnknownEffect(UserLocale)(locale).pipe(
    Effect.mapError(
      () =>
        new APIError("BAD_REQUEST", {
          message: "Unsupported user language",
        }),
    ),
  );

const UserNameWrite = Schema.Trim.check(Schema.isNonEmpty()).annotate({
  identifier: "UserNameWrite",
});

const OAuthGrantSession = Schema.Struct({
  activeOrganizationId: Schema.optional(Schema.NullOr(Schema.NonEmptyString)),
  impersonatedBy: Schema.optional(Schema.NullOr(Schema.NonEmptyString)),
  impersonatedByOrganizationId: Schema.optional(
    Schema.NullOr(Schema.NonEmptyString),
  ),
}).annotate({ identifier: "OAuthGrantSession" });

const isMcpConsent = (scopes: readonly string[]) =>
  scopes.some((scope) => scope === "mcp:read" || scope === "mcp:write");

const selectedConsentOrganization = () => {
  const endpoint = tryGetCurrentAuthEndpointContext();
  // Better Auth internally redispatches approval to /oauth2/authorize.
  // The original HTTP request stays a consent POST during both steps.
  const request = endpoint?.request;
  return request?.method === "POST" &&
    new URL(request.url).pathname === "/api/auth/oauth2/consent"
    ? request.headers.get("x-oauth-consent-organization")
    : undefined;
};

const oauthAdminPrivileges = ({ user }: { user?: unknown }) => {
  const decoded = Schema.decodeUnknownOption(
    Schema.Struct({ role: Schema.String }).annotate({
      identifier: "OAuthAdminRole",
    }),
  )(user);
  return (
    Option.isSome(decoded) &&
    decoded.value.role.split(",").some((role) => role.trim() === "admin")
  );
};

export const validateUserNameWrite = (name: typeof Schema.Unknown.Type) =>
  Schema.decodeUnknownEffect(UserNameWrite)(name).pipe(
    Effect.mapError(
      () =>
        new APIError("BAD_REQUEST", { message: "User name must not be blank" }),
    ),
  );

export const defaultUserName = (user: PersonalOrganizationUser) =>
  user.name.trim() || user.email.split("@")[0]?.trim() || user.id;

interface OrganizationParentInput {
  readonly [key: string]: typeof Schema.Unknown.Type;
  readonly parentId?: typeof Schema.Unknown.Type;
}

const organizationParentId = (value: OrganizationParentInput) =>
  Option.getOrNull(
    Schema.decodeUnknownOption(Schema.NonEmptyString)(value.parentId),
  );

const validateOrganizationParent = ({
  organizationId,
  parentId,
  userId,
}: {
  organizationId?: string;
  parentId: string | null;
  userId: string;
}) =>
  Effect.gen(function* () {
    if (!parentId) return;
    if (parentId === organizationId) {
      return yield* Effect.fail(
        new APIError("BAD_REQUEST", {
          message: "An organization cannot be its own parent",
        }),
      );
    }

    const sql = yield* SqlClient.SqlClient;
    const [parent] = yield* SqlSchema.findAll({
      Request: Schema.String,
      Result: OrganizationRow,
      execute: (id) => sql`SELECT * FROM organization WHERE id = ${id} LIMIT 1`,
    })(parentId);

    if (!parent || parent.parentId) {
      return yield* Effect.fail(
        new APIError("BAD_REQUEST", {
          message: "Parent organization must be a root organization",
        }),
      );
    }

    const [actors, parentMembers] = yield* Effect.all([
      SqlSchema.findAll({
        Request: Schema.String,
        Result: RoleRow,
        execute: (id) => sql`SELECT role FROM "user" WHERE id = ${id} LIMIT 1`,
      })(userId),
      SqlSchema.findAll({
        Request: Schema.String,
        Result: RoleRow,
        execute: (id) =>
          sql`SELECT role FROM member WHERE organization_id = ${parentId} AND user_id = ${id} LIMIT 1`,
      })(userId),
    ]);
    const actor = actors[0];
    const parentMember = parentMembers[0];
    const isPlatformAdmin =
      actor?.role?.split(",").some((role) => role.trim() === "admin") ?? false;
    const canManageParent =
      parentMember?.role
        ?.split(",")
        .some((role) => role === "owner" || role === "admin") ?? false;

    if (!isPlatformAdmin && !canManageParent) {
      return yield* Effect.fail(
        new APIError("FORBIDDEN", {
          message: "Parent organization admin access is required",
        }),
      );
    }
  });

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
const betterAuthUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const projectContextCookie = "krakstack-auth.project_context";

const organizationSlugPart = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

type PersonalOrganizationUser = {
  email: string;
  id: string;
  name: string;
};

const personalOrganizationName = (user: PersonalOrganizationUser) =>
  defaultUserName(user);

const personalOrganizationSlugPart = (user: PersonalOrganizationUser) =>
  organizationSlugPart(personalOrganizationName(user)) || "user";

const cookieValue = (headers: Headers | undefined, name: string) => {
  const cookie = headers?.get("cookie");
  if (!cookie) return null;

  return (
    cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${name}=`))
      ?.slice(name.length + 1) ?? null
  );
};

const decodeCookieValue = (value: string | null) => {
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
};

const projectIdFromContext = (context: GenericEndpointContext | null) =>
  decodeCookieValue(cookieValue(context?.headers, projectContextCookie));

const connectSessionProject = async (
  session: {
    userId: string;
    activeOrganizationId?: unknown;
  } | null,
  context: GenericEndpointContext | null,
) => {
  const projectId = projectIdFromContext(context);
  if (!projectId || !session?.userId) return;
  const activeOrganizationId = Option.getOrNull(
    Schema.decodeUnknownOption(Schema.String)(session.activeOrganizationId),
  );

  try {
    await runWithDatabase(
      connectProjectSession({
        projectId,
        userId: session.userId,
        activeOrganizationId,
      }),
    );
  } catch (error) {
    console.error("Failed to connect auth session to project", error);
  }
};

export const createAuth = ({
  allowedHosts,
  cookieDomain,
  projectId = null,
  fixedBaseURL,
  sharedSsoRedirectURI,
  mcpResource,
  mcpDynamicClientRegistration = Boolean(mcpResource),
  mcpScopes = ["mcp:read"],
  auditRun = (effect) => nativeAuditRuntime.runPromise(effect),
  deletionRun = (effect) => accountDeletionRuntime.runPromise(effect),
}: {
  allowedHosts: readonly string[];
  cookieDomain?: string | undefined;
  projectId?: string | null;
  fixedBaseURL?: string;
  sharedSsoRedirectURI?: string;
  mcpResource?: string;
  mcpDynamicClientRegistration?: boolean;
  mcpScopes?: readonly ("mcp:read" | "mcp:write")[];
  auditRun?: Parameters<typeof makeNativeAudit>[0];
  deletionRun?: <E>(
    effect: Effect.Effect<void, E, AccountDeletions>,
  ) => Promise<void>;
}) => {
  let createPersonalOrganization:
    | ((
        user: PersonalOrganizationUser,
        slug: string,
      ) => Promise<{ id: string }>)
    | undefined;
  const provisionPersonalOrganization = Effect.fn(
    "Auth.provisionPersonalOrganization",
  )(function* (user: PersonalOrganizationUser) {
    const sql = yield* SqlClient.SqlClient;
    const findPersonal = SqlSchema.findAll({
      Request: Schema.String,
      Result: IdRow,
      execute: (id) =>
        sql`SELECT id FROM organization WHERE user_id = ${id} LIMIT 1`,
    });
    const [current] = yield* findPersonal(user.id);
    if (current) return current.id;

    const slugPart = personalOrganizationSlugPart(user);
    const preferredSlug = `${slugPart}-org`;
    const [existing] = yield* SqlSchema.findAll({
      Request: Schema.String,
      Result: IdRow,
      execute: (slug) =>
        sql`SELECT id FROM organization WHERE slug = ${slug} LIMIT 1`,
    })(preferredSlug);
    const slug = existing
      ? `${slugPart}-${organizationSlugPart(user.id)}-org`
      : preferredSlug;
    const createOrganization = createPersonalOrganization;
    if (!createOrganization) {
      return yield* Effect.die("Auth is not initialized");
    }
    return yield* Effect.tryPromise({
      try: () => createOrganization(user, slug),
      catch: (cause) => new PersonalOrganizationProvisionError({ cause }),
    }).pipe(
      Effect.map((created) => created.id),
      Effect.catch((cause) =>
        Effect.gen(function* () {
          const [concurrentlyCreated] = yield* findPersonal(user.id);
          if (concurrentlyCreated) return concurrentlyCreated.id;
          return yield* cause;
        }),
      ),
    );
  });

  const crossSubDomainCookies: NonNullable<
    NonNullable<BetterAuthOptions["advanced"]>["crossSubDomainCookies"]
  > = { enabled: !isDev };
  if (cookieDomain) crossSubDomainCookies.domain = cookieDomain;

  const oauthOptions: Parameters<typeof oauthProvider>[0] = {
    loginPage: "/sign-in",
    consentPage: "/consent",
    allowDynamicClientRegistration:
      Boolean(mcpResource) && mcpDynamicClientRegistration,
    allowUnauthenticatedClientRegistration:
      Boolean(mcpResource) && mcpDynamicClientRegistration,
    clientRegistrationDefaultResources: mcpResource ? [mcpResource] : [],
    clientRegistrationAllowedResources: [],
    clientRegistrationDefaultScopes: [...mcpScopes, "offline_access"],
    clientRegistrationAllowedScopes: ["openid", "profile", "email"],
    clientRegistrationRequirePKCE: true,
    clientReference: ({ session }) =>
      Option.getOrUndefined(
        Schema.decodeUnknownOption(Schema.String)(
          session?.activeOrganizationId,
        ),
      ),
    clientPrivileges: oauthAdminPrivileges,
    resourcePrivileges: oauthAdminPrivileges,
    postLogin: {
      page: "/consent",
      shouldRedirect: ({ session, scopes }) =>
        Boolean(mcpResource) &&
        isMcpConsent(scopes) &&
        !session.activeOrganizationId &&
        !session.impersonatedBy &&
        !session.impersonatedByOrganizationId &&
        !selectedConsentOrganization(),
      consentReferenceId: async ({ session, user, scopes }) => {
        if (!isMcpConsent(scopes)) return undefined;
        if (!mcpResource)
          throw new APIError("FORBIDDEN", {
            message: "MCP is not enabled for this project host",
          });
        const grantSession =
          Schema.decodeUnknownSync(OAuthGrantSession)(session);
        // The consent POST can choose a grant organization without mutating the
        // browser session. Authorization outside consent uses the active org.
        const organizationId =
          selectedConsentOrganization() ?? grantSession.activeOrganizationId;
        if (
          !organizationId ||
          grantSession.impersonatedBy ||
          grantSession.impersonatedByOrganizationId
        ) {
          throw new APIError("FORBIDDEN", {
            message:
              "An organization member session is required for MCP authorization",
          });
        }
        const members = await runWithDatabase(
          Effect.gen(function* () {
            const sql = yield* SqlClient.SqlClient;
            return yield* SqlSchema.findAll({
              Request: Schema.Struct({
                organizationId: Schema.String,
                userId: Schema.String,
              }),
              Result: IdRow,
              execute: ({ organizationId, userId }) =>
                sql`SELECT id FROM member WHERE organization_id = ${organizationId} AND user_id = ${userId} LIMIT 1`,
            })({ organizationId, userId: user.id });
          }),
        );
        if (!members.length)
          throw new APIError("FORBIDDEN", {
            message:
              "Organization membership is required for MCP authorization",
          });
        return organizationId;
      },
    },
    scopes: [
      "openid",
      "profile",
      "email",
      "offline_access",
      "mcp:read",
      "mcp:write",
    ],
    customAccessTokenClaims: ({ referenceId, scopes, resources }) => {
      if (
        scopes.some((scope) => scope === "mcp:read" || scope === "mcp:write") &&
        (!mcpResource ||
          resources?.length !== 1 ||
          resources[0] !== mcpResource)
      ) {
        throw new APIError("FORBIDDEN", {
          message: "MCP resource does not belong to this project host",
        });
      }
      return referenceId ? { organization_id: referenceId } : {};
    },
  };
  if (validAudiences || mcpResource)
    oauthOptions.resources = Array.from(
      new Set([
        ...(validAudiences ?? []),
        ...(mcpResource ? [mcpResource] : []),
      ]),
    );
  const socialProviderOptions =
    googleClientId && googleClientSecret
      ? {
          socialProviders: {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
            },
          },
        }
      : {};

  const nativeAudit = makeNativeAudit(auditRun, projectId);
  const auth = betterAuth({
    rateLimit: { customRules: { "/oauth2/register": { window: 60, max: 10 } } },
    disabledPaths: ["/token"],
    appName: "Krakstack Auth",
    // BA diagnostics can interpolate emails and attach OAuth state/provider
    // errors. Keep diagnostic severity, not their untrusted text or arguments.
    logger: {
      level: "warn",
      log: (level) => console.warn("Better Auth diagnostic", { level }),
    },
    onAPIError: {
      onError: (error) => {
        if (isAPIError(error)) return;
        // Otherwise better-call prints the raw exception (including SQL and
        // provider errors). A generic APIError also gives every audit-outage
        // rejection the same response, independent of reset-token validity.
        console.error("Better Auth native handler failed");
        throw new APIError("INTERNAL_SERVER_ERROR", {
          message: "Authentication request failed",
        });
      },
    },
    baseURL: fixedBaseURL ?? {
      allowedHosts: Array.from(allowedHosts),
      protocol: isDev ? "http" : "https",
      fallback: betterAuthUrl,
    },
    trustedOrigins: async (request) => [
      ...(await trustedOriginsForRequest(request)),
      ...(request &&
      /\/api\/auth\/(?:sign-in\/sso$|sso\/callback(?:\/|$))/.test(
        new URL(request.url).pathname,
      )
        ? ssoIdpOrigins
        : []),
    ],
    database: databasePool,
    verification: { fields: coreSqlFields.verification },
    advanced: {
      // BetterAuthRequest strips untrusted forwarding headers and restores only
      // the consumer origin authorized by the service API key.
      trustedProxyHeaders: true,
      cookiePrefix: "krakstack-auth",
      crossSubDomainCookies,
      defaultCookieAttributes: {
        sameSite: isDev ? "lax" : "none",
        secure: !isDev,
        httpOnly: true,
      },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: async ({ user, url }, request) => {
        await sendResetPasswordEmail({ request, to: user.email, url });
      },
      onPasswordReset: async ({ user }) => {
        markNativeAuthMutation({ userId: user.id, kind: "password_reset" });
      },
    },
    emailVerification: {
      autoSignInAfterVerification: true,
      afterEmailVerification: async (user) => {
        markNativeAuthMutation({ userId: user.id, kind: "email_verified" });
      },
    },
    ...socialProviderOptions,
    account: {
      fields: coreSqlFields.account,
      encryptOAuthTokens: true,
      accountLinking: {
        allowUnlinkingAll: true,
      },
    },
    user: {
      fields: coreSqlFields.user,
      deleteUser: {
        enabled: deletionEnabled(),
        beforeDelete: (user) => deletionRun(prepareNativeDeletion(user.id)),
      },
      additionalFields: {
        locale: {
          type: "string",
          required: false,
          validator: { input: Schema.toStandardSchemaV1(UserLocale) },
        },
        metadata: {
          type: "json",
          required: false,
          validator: { input: UserMetadataStandard },
        },
      },
    },
    session: {
      fields: coreSqlFields.session,
      freshAge: 60 * 5,
      cookieCache: {
        enabled: false,
        maxAge: 60 * 5,
      },
    },
    hooks: nativeAudit.hooks,
    databaseHooks: {
      verification: {
        create: {
          after: async (verification, context) => {
            if (
              !context ||
              ![
                "/oauth2/authorize",
                "/oauth2/consent",
                "/oauth2/continue",
              ].includes(context.path ?? "")
            )
              return;
            const authorization = Schema.decodeOption(
              OAuthAuthorizationActivity,
            )(verification.value);
            const session = Schema.decodeUnknownOption(
              OAuthAuthorizationSession,
            )(context.context.session);
            if (
              Option.isNone(authorization) ||
              Option.isNone(session) ||
              authorization.value.userId !== session.value.user.id ||
              authorization.value.sessionId !== session.value.session.id
            )
              return;
            // Only the provider's persisted, validated authorization code supplies
            // the client ID. Never infer project attribution from browser cookies.
            const record = async () => {
              const [client] = await runWithDatabase(
                Effect.gen(function* () {
                  const sql = yield* SqlClient.SqlClient;
                  return yield* SqlSchema.findAll({
                    Request: Schema.String,
                    Result: AuthenticationActivityProject,
                    execute: (clientId) =>
                      sql`SELECT project_id FROM oauth_client WHERE client_id = ${clientId} AND disabled IS NOT TRUE LIMIT 1`,
                  })(authorization.value.query.client_id);
                }),
              );
              if (client?.projectId)
                await auditRun(
                  trackActiveUser(session.value, client.projectId).pipe(
                    Effect.catch(() =>
                      Effect.logWarning(
                        "OAuth authentication activity could not be recorded",
                      ),
                    ),
                  ),
                );
            };
            await record().catch(() =>
              console.warn(
                "OAuth authentication activity could not be recorded",
              ),
            );
          },
        },
      },
      user: {
        delete: {
          before: (user) => {
            // Also covers admin removal, which bypasses deleteUser.enabled.
            assertDeletionEnabled();
            return deletionRun(onDeleteUser({ userId: user.id }));
          },
          after: async (user) => {
            markNativeAuthMutation({ userId: user.id, kind: "user_deleted" });
          },
        },
        create: {
          before: (user, context) =>
            Effect.runPromise(
              Effect.gen(function* () {
                yield* validateUserMetadataWrite(user.metadata);
                const locale =
                  user.locale === undefined
                    ? LocaleContext.fromHeaders(new Headers(context?.headers))
                        .locale
                    : yield* validateUserLocaleWrite(user.locale);
                return {
                  data: { ...user, locale, name: defaultUserName(user) },
                };
              }),
            ),
          after: async (user) => {
            markNativeAuthMutation({ userId: user.id, kind: "user_created" });
            if (user.isAnonymous === true) return;
            await runWithDatabase(provisionPersonalOrganization(user));
          },
        },
        update: {
          before: (user) =>
            Effect.runPromise(
              Effect.gen(function* () {
                yield* validateUserMetadataWrite(user.metadata);
                if (user.locale !== undefined)
                  yield* validateUserLocaleWrite(user.locale);
                if (user.name !== undefined) {
                  const name = yield* validateUserNameWrite(user.name);
                  return { data: { ...user, name } };
                }
              }),
            ),
        },
      },
      session: {
        delete: {
          after: async (session) => {
            markNativeSessionRevocation(session.userId);
          },
        },
        create: {
          before: async (session, context) => {
            if (
              context?.path === "/sso/callback/:providerId" ||
              context?.path === "/sso/callback"
            ) {
              const sso = Schema.decodeUnknownOption(SsoSessionContext)(
                context.context,
              );
              if (
                Option.isNone(sso) ||
                sso.value.krakstackSsoSession.userId !== session.userId
              ) {
                throw new APIError("FORBIDDEN", {
                  message: "SSO membership is required",
                });
              }
              return {
                data: {
                  ...session,
                  activeOrganizationId:
                    sso.value.krakstackSsoSession.organizationId,
                },
              };
            }
            return await runWithDatabase(
              Effect.gen(function* () {
                const sql = yield* SqlClient.SqlClient;
                const [sessionUser] = yield* SqlSchema.findAll({
                  Request: Schema.String,
                  Result: UserRow,
                  execute: (id) =>
                    sql`SELECT * FROM "user" WHERE id = ${id} LIMIT 1`,
                })(session.userId);
                if (!sessionUser || sessionUser.isAnonymous === true) return;

                const organizationId =
                  yield* provisionPersonalOrganization(sessionUser);
                if (session.activeOrganizationId) return;

                return {
                  data: {
                    ...session,
                    activeOrganizationId: organizationId,
                  },
                };
              }),
            );
          },
          after: connectSessionProject,
        },
        update: {
          after: connectSessionProject,
        },
      },
    },
    plugins: [
      withSqlNames(organizationSso(trustedOriginsForRequest, sharedSsoRedirectURI)),
      withSqlNames(openAPI()),
      withSqlNames(admin()),
      withSqlNames(anonymous()),
      withSqlNames(jwt({ disableSettingJwtHeader: true })),
      withSqlNames(
        emailOTP({
          overrideDefaultEmailVerification: true,
          disableSignUp: false,
          storeOTP: "encrypted",
          allowedAttempts: 5,
          sendVerificationOTP: async ({ email, otp, type }, context) => {
            await sendEmailVerificationOtpEmail({
              request: context?.request,
              to: email,
              otp,
              type,
            });
          },
        }),
      ),
      withSqlNames(
        lastLoginMethod({
          cookieName: "krakstack-auth.last_used_login_method",
          storeInDatabase: true,
          customResolveMethod: (context) => {
            if (context.path === "/sign-in/email-otp") return "email-otp";
            if (context.path === "/sso/callback" || context.path === "/sso/callback/:providerId")
              return "sso";
            return null;
          },
        }),
      ),
      withSqlNames(
        twoFactor({
          issuer: "Krakstack Auth",
          allowPasswordless: true,
          otpOptions: {
            sendOTP: async ({ user, otp }, context) => {
              await sendTwoFactorOtpEmail({
                request: context?.request,
                to: user.email,
                otp,
              });
            },
            period: 5,
            allowedAttempts: 5,
            storeOTP: "encrypted",
          },
        }),
      ),
      withSqlNames(
        organization({
          allowUserToCreateOrganization: true,
          invitationExpiresIn: 14 * 24 * 60 * 60,
          membershipLimit: 100,
          roles: organizationAuthRoles,
          schema: {
            organization: {
              additionalFields: {
                userId: {
                  type: "string",
                  required: false,
                  fieldName: "user_id",
                },
                parentId: {
                  type: "string",
                  required: false,
                  fieldName: "parent_id",
                },
              },
            },
          },
          organizationHooks: {
            beforeCreateOrganization: async ({ organization, user }) => {
              const parentId = organizationParentId(organization);
              await runWithDatabase(
                validateOrganizationParent({ parentId, userId: user.id }),
              );
              const slugPart = personalOrganizationSlugPart(user);
              const personalSlugs = [
                `${slugPart}-org`,
                `${slugPart}-${organizationSlugPart(user.id)}-org`,
              ];

              return {
                data: {
                  ...organization,
                  userId: personalSlugs.includes(organization.slug ?? "")
                    ? user.id
                    : null,
                },
              };
            },
            beforeUpdateOrganization: async ({ organization, member }) => {
              return await runWithDatabase(
                Effect.gen(function* () {
                  yield* validateOrganizationParent({
                    organizationId: member.organizationId,
                    parentId: organizationParentId(organization),
                    userId: member.userId,
                  });
                  const sql = yield* SqlClient.SqlClient;
                  const [current] = yield* SqlSchema.findAll({
                    Request: Schema.String,
                    Result: OrganizationRow,
                    execute: (id) =>
                      sql`SELECT * FROM organization WHERE id = ${id} LIMIT 1`,
                  })(member.organizationId);

                  const data = {
                    ...organization,
                    userId: current?.userId ?? null,
                  };
                  if (organization.metadata) {
                    data.metadata = mergeOrganizationMetadata(
                      current?.metadata,
                      organization.metadata,
                    );
                  }
                  return { data };
                }),
              );
            },
            beforeDeleteOrganization: async ({ organization }) => {
              assertDeletionEnabled();
              if (organization.userId) {
                throw new APIError("FORBIDDEN", {
                  message: "Personal organizations cannot be deleted",
                });
              }
              await deletionRun(
                onDeleteOrganization({ organizationId: organization.id }),
              );
            },
            afterDeleteOrganization: async ({ organization }) => {
              await runWithDatabase(
                Effect.gen(function* () {
                  const sql = yield* SqlClient.SqlClient;
                  yield* sql`DELETE FROM apikey WHERE config_id = 'organization' AND reference_id = ${organization.id}`;
                }),
              );
            },
          },
        }),
      ),
      withSqlNames(organizationImpersonation()),
      withSqlNames(
        apiKey([
          {
            configId: "user",
            defaultPrefix: "user_",
            references: "user",
            enableMetadata: true,
            permissions: { defaultPermissions: {} },
            rateLimit: apiKeyRateLimit,
          },
          {
            configId: "organization",
            defaultPrefix: "org_",
            references: "organization",
            enableMetadata: true,
            permissions: { defaultPermissions: {} },
            rateLimit: apiKeyRateLimit,
          },
          {
            configId: "service",
            defaultPrefix: "svc_",
            references: "user",
            enableMetadata: true,
            permissions: { defaultPermissions: {} },
            rateLimit: {
              enabled: true,
              timeWindow: 1000 * 60 * 60 * 24,
              maxRequests: 10000,
            },
          },
        ]),
      ),
      ...(mcpResource ? [mcpRegistration()] : []),
      withSqlNames(oauthProvider(oauthOptions)),
      nativeSessionTracing(),
      nativeAudit.plugin,
    ],
  });

  createPersonalOrganization = (user, slug) =>
    auth.api.createOrganization({
      body: {
        name: personalOrganizationName(user),
        slug,
        userId: user.id,
      },
    });

  return auth;
};

const authByRequestScope = new Map<string, ReturnType<typeof createAuth>>();

export const authForRequest = async (request: Request) => {
  const host = hostFromRequest(request);
  const context = await authDomainContextForRequest(request);
  const allowedHosts = Array.from(
    new Set([...(await allowedHostsForRequest()), ...(context?.hosts ?? [])]),
  );
  const cookieDomain = context?.cookieDomain;
  const projectId = context?.projectId ?? null;
  const mcp =
    projectId && host
      ? await runWithDatabase(
          resolveProjectMcp({
            projectId,
            host,
            protocol: isDev ? "http" : "https",
          }),
        )
      : null;
  const cacheKey = `${host}|${cookieDomain ?? ""}|${allowedHosts.join(",")}|${projectId ?? ""}|${JSON.stringify(mcp)}`;

  const cached = authByRequestScope.get(cacheKey);
  if (cached) return cached;

  // Policy is persisted and re-read on each request, including across server
  // instances. Evict old snapshots for this host rather than accumulating edits.
  for (const key of authByRequestScope.keys()) {
    if (key.startsWith(`${host}|`)) authByRequestScope.delete(key);
  }
  const next = createAuth({
    allowedHosts,
    cookieDomain,
    projectId,
    mcpResource: mcp?.url,
    mcpDynamicClientRegistration: mcp?.dynamicClientRegistration ?? false,
    mcpScopes: mcp?.scopes,
  });
  authByRequestScope.set(cacheKey, next);
  return next;
};

export type Auth = ReturnType<typeof createAuth>;
export type AuthSession = Auth["$Infer"]["Session"];
