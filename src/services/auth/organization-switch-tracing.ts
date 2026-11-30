import { isAPIError } from "better-auth/api";
import { Schema } from "effect";

const SwitchInput = Schema.Struct({
  organizationId: Schema.optional(Schema.NullOr(Schema.String)),
  organizationSlug: Schema.optional(Schema.String),
}).annotate({ identifier: "OrganizationSwitchTraceInput" });

const OrganizationIdentity = Schema.Struct({ id: Schema.String }).annotate({
  identifier: "OrganizationSwitchTraceIdentity",
});

export const traceOrganizationSwitchTarget = async ({
  body,
  returned,
  activeOrganizationId,
  findOrganization,
}: {
  body: unknown;
  returned: unknown;
  activeOrganizationId?: string | null;
  findOrganization: (
    field: "id" | "slug",
    value: string,
  ) => Promise<typeof OrganizationIdentity.Type | null>;
}) => {
  if (!isAPIError(returned)) {
    // The native handler returns the organization it successfully resolved.
    const organization = Schema.decodeUnknownOption(OrganizationIdentity)(returned);
    return organization._tag === "Some" ? organization.value.id : undefined;
  }
  if (returned.body?.code !== "USER_IS_NOT_A_MEMBER_OF_THE_ORGANIZATION") return;
  const decoded = Schema.decodeUnknownOption(SwitchInput)(body);
  if (decoded._tag === "None" || decoded.value.organizationId === null) return;
  const { organizationId, organizationSlug } = decoded.value;
  const id = organizationId || (!organizationSlug ? activeOrganizationId : undefined);
  const field = id ? "id" : "slug";
  const value = id || organizationSlug;
  if (!value) return;

  // On denial Better Auth returns no organization. Confirm existence before
  // exporting an ID; never record an arbitrary body value or slug verbatim.
  const row = await findOrganization(field, value).catch(() => null);
  const organization = Schema.decodeUnknownOption(OrganizationIdentity)(row);
  return organization._tag === "Some" ? organization.value.id : undefined;
};
