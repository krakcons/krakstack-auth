export const AUTH_CLIENT_CHANGE_EVENT = "krakstack-auth:change";

export const notifyAuthChange = () => {
  globalThis.window?.dispatchEvent(new Event(AUTH_CLIENT_CHANGE_EVENT));
};
