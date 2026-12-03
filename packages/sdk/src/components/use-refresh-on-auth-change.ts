import { useEffect } from "react";
import { AUTH_CLIENT_CHANGE_EVENT } from "./auth-provider/events.js";

/** Keeps component-local, legacy reads in sync during the query migration. */
export const useRefreshOnAuthChange = (refresh: () => void) => {
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener(AUTH_CLIENT_CHANGE_EVENT, refresh);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener(AUTH_CLIENT_CHANGE_EVENT, refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);
};
