import { Schema } from "effect";
import { AuthInvitation } from "../../auth/schema.js";
import { ExtraOrganizationPublicProfile } from "../../extra/schema.js";
import { MemberRequiredMessagesSchema } from "./messages.js";

export const MemberRequiredPropsSchema = Schema.Struct({
  organizationId: Schema.String,
  contactEmail: Schema.optional(Schema.String),
  signInHref: Schema.optional(Schema.String),
  messages: Schema.optional(MemberRequiredMessagesSchema),
}).annotate({ identifier: "MemberRequiredProps" });

export type MemberRequiredSharedProps = typeof MemberRequiredPropsSchema.Type;

export const MemberAccessScope = Schema.Struct({
  organizationId: Schema.String,
  baseUrl: Schema.optional(Schema.String),
  locale: Schema.optional(Schema.Literals(["en", "fr"])),
  userId: Schema.String,
  sessionId: Schema.String,
}).annotate({ identifier: "MemberAccessScope" });
export type MemberAccessScope = typeof MemberAccessScope.Type;

export const MemberAccess = Schema.Union([
  Schema.Struct({ allowed: Schema.Literal(true) }),
  Schema.Struct({
    allowed: Schema.Literal(false),
    organization: Schema.NullOr(ExtraOrganizationPublicProfile),
    invitation: Schema.NullOr(AuthInvitation),
  }),
]).annotate({ identifier: "MemberAccess" });
export type MemberAccess = typeof MemberAccess.Type;
