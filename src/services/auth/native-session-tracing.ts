import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { tryGetCurrentAuthEndpointContext } from "@better-auth/core/context";
import { trace, type Attributes, type Span } from "@opentelemetry/api";
import { Schema } from "effect";
import { traceOrganizationSwitchTarget } from "./organization-switch-tracing";

const TraceSession = Schema.Struct({
  user: Schema.Struct({ id: Schema.String }),
  session: Schema.Struct({
    activeOrganizationId: Schema.optional(Schema.NullOr(Schema.String)),
    impersonatedBy: Schema.optional(Schema.NullOr(Schema.String)),
  }),
}).annotate({ identifier: "NativeAuthTraceSession" });

const decodeTraceSession = Schema.decodeUnknownOption(TraceSession);

const sessionTraceAttributes = ({ user, session }: typeof TraceSession.Type): Attributes => {
  const attributes: Attributes = {
    "app.actor.type": "user",
    "app.actor.id": user.id,
    "app.auth.method": "session",
    "user.id": user.id,
  };
  if (session.impersonatedBy) attributes["app.auth.impersonator.id"] = session.impersonatedBy;
  if (session.activeOrganizationId) attributes["organization.id"] = session.activeOrganizationId;
  return attributes;
};

export const nativeSessionTracing = () => {
  // Matchers run on the operation span, outside the child spans for the hooks.
  const operationSpans = new WeakMap<object, Span>();
  const sessions = new WeakMap<Span, typeof TraceSession.Type>();
  const captureOperationSpan = ({ context }: { context: object }) => {
    const span = trace.getActiveSpan();
    if (!span?.isRecording()) return false;
    operationSpans.set(context, span);
    return true;
  };
  const attributeSession = (span: Span, session: ReturnType<typeof decodeTraceSession>) => {
    if (session._tag === "None") return;
    span.setAttributes(sessionTraceAttributes(session.value));
    sessions.set(span, session.value);
  };

  return {
    id: "native-session-tracing",
    hooks: {
      before: [
        {
          matcher: captureOperationSpan,
          handler: createAuthMiddleware(async (ctx) => {
            const span = operationSpans.get(ctx.context);
            if (!span) return;
            const adapter = ctx.context.internalAdapter;
            attributeSession(span, decodeTraceSession(ctx.context.session));

            return {
              context: {
                context: {
                  internalAdapter: {
                    ...adapter,
                    // Observe the native lookup; never initiate another DB
                    // read or alter the session returned to the handler.
                    findSession: async (token: string) => {
                      const endpoint = tryGetCurrentAuthEndpointContext();
                      const result = await adapter.findSession(token);
                      if (
                        !endpoint?.getSignedCookie ||
                        !span.isRecording() ||
                        !result ||
                        !(result.session.expiresAt > new Date())
                      )
                        return result;

                      // Some endpoints look up target or newly issued
                      // sessions too. Only attribute the caller's cookie.
                      const signedToken = await endpoint
                        .getSignedCookie(
                          endpoint.context.authCookies.sessionToken.name,
                          endpoint.context.secret,
                        )
                        .catch(() => null);
                      if (signedToken === token) attributeSession(span, decodeTraceSession(result));
                      return result;
                    },
                  },
                },
              },
            };
          }),
        },
      ],
      after: [
        {
          matcher: (ctx) => ctx.path === "/organization/set-active" && captureOperationSpan(ctx),
          handler: createAuthMiddleware(async (ctx) => {
            const span = operationSpans.get(ctx.context);
            if (!span) return;
            const session = sessions.get(span);
            if (!session) return;
            const targetId = await traceOrganizationSwitchTarget({
              body: ctx.body,
              returned: ctx.context.returned,
              activeOrganizationId: session.session.activeOrganizationId,
              findOrganization: (field, value) =>
                ctx.context.adapter.findOne<{ id: string }>({
                  model: "organization",
                  where: [{ field, value }],
                  select: ["id"],
                }),
            });
            if (targetId) span.setAttribute("app.auth.target_organization.id", targetId);
          }),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
};
