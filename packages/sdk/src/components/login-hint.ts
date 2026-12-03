import { Schema } from "effect";
import { EmailAddress } from "../schema.js";

export const readLoginHint = (search: URLSearchParams) =>
  (search.get("login_hint") ?? search.get("email") ?? "").trim();

export const writeLoginHint = (search: URLSearchParams, email: string) => {
  search.delete("email");
  const hint = email.trim();
  if (hint) search.set("login_hint", hint);
  else search.delete("login_hint");
};

const decodeHint = Schema.decodeUnknownOption(EmailAddress);
const returnOrigin = "https://auth-return.invalid";

export const readEmailHint = (search: URLSearchParams) => {
  const hint = decodeHint(readLoginHint(search).toLowerCase());
  return hint._tag === "Some" ? hint.value : undefined;
};

export const getAuthReturnDestination = (path?: string) => {
  if (!path?.startsWith("/") || path.startsWith("//")) return undefined;
  const target = URL.parse(path, returnOrigin);
  if (target?.origin !== returnOrigin || target.pathname.startsWith("//"))
    return undefined;

  const emailHint = readEmailHint(target.searchParams);
  target.searchParams.delete("login_hint");
  target.searchParams.delete("email");
  return {
    emailHint,
    withoutEmail: `${target.pathname}${target.search}${target.hash}`,
  };
};

export const readAccountSwitch = (
  searchString: string,
  redirectTarget?: string,
) => {
  const search = new URLSearchParams(searchString);
  const destination = getAuthReturnDestination(redirectTarget);
  const emailHint =
    search.has("login_hint") || search.has("email")
      ? readEmailHint(search)
      : destination?.emailHint;
  return emailHint
    ? { emailHint, continueHref: destination?.withoutEmail ?? null }
    : null;
};

export const shouldSwitchAccount = (
  user: { email: string; emailVerified: boolean },
  emailHint: string,
) => !user.emailVerified || user.email.trim().toLowerCase() !== emailHint;

export const shouldSignIn = (
  user: Parameters<typeof shouldSwitchAccount>[0] | null | undefined,
  emailHint?: string,
) => !user || (emailHint !== undefined && shouldSwitchAccount(user, emailHint));

/** Resolve the sign-in requirement and safe local return path for a route. */
export const resolveSignIn = ({
  user,
  search = "",
  returnTo,
}: {
  user: Parameters<typeof shouldSignIn>[0];
  search?: string | undefined;
  returnTo?: string | undefined;
}) => {
  const emailHint = readAccountSwitch(search, returnTo)?.emailHint;
  return {
    emailHint,
    needsSignIn: shouldSignIn(user, emailHint),
    returnTo: getAuthReturnDestination(returnTo)?.withoutEmail,
  };
};
const LAST_LOGIN_METHOD_COOKIE = "krakstack-auth.last_used_login_method";

export const getLastUsedLoginMethod = () => {
  const cookies = globalThis.document?.cookie;
  if (!cookies) return undefined;

  for (const cookie of cookies.split(";")) {
    const [name, ...parts] = cookie.trim().split("=");
    if (name !== LAST_LOGIN_METHOD_COOKIE) continue;
    const value = parts.join("=");
    try {
      return decodeURIComponent(value) || undefined;
    } catch {
      return value || undefined;
    }
  }
  return undefined;
};
