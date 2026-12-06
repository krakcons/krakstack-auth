import type { GetSessionResponse } from "../auth/schema.js";

export const organizationScope = <
  Provider extends {
    baseUrl?: string | undefined;
    session: typeof GetSessionResponse.Type;
  },
>(
  props: { organizationId?: string | undefined; baseUrl?: string | undefined },
  provider?: Provider,
) => {
  const baseUrl = props.baseUrl ?? provider?.baseUrl;
  const source = baseUrl === provider?.baseUrl ? provider : undefined;
  const organizationId =
    props.organizationId ??
    source?.session?.session.activeOrganizationId ??
    undefined;
  return { baseUrl, organizationId, source };
};
