import { KrakstackAuthRequired } from "@krak-stack/auth/auth-provider/html";
import { Loading } from "@krak-stack/registry/loading/html";
import type { Html } from "effect/ui/html";

// Render inside KrakstackAuthProvider.
export const Example = <Msg>(h: Html.H<Msg>) =>
  KrakstackAuthRequired(h, {
    props: {},
    slots: {
      content: h.main.children("Your page content"),
      fallback: Loading(h, { props: {} }),
    },
  });
