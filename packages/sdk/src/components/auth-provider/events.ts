export const AUTH_CLIENT_CHANGE_EVENT = "krakstack-auth:change";

export const notifyAuthChange = () => {
  globalThis.window?.dispatchEvent(new Event(AUTH_CLIENT_CHANGE_EVENT));
};

export const AUTH_SESSION_CHANGE_EVENT = "krakstack-auth:session-change";

// Don't retrigger the membership check that just set the active organization.
export const notifyAuthSessionChange = () => {
  globalThis.window?.dispatchEvent(new Event(AUTH_SESSION_CHANGE_EVENT));
};

// Identity changes must discard the host router and query caches before guards run.
export const reloadAfterImpersonation = () => {
  window.location.reload();
};
