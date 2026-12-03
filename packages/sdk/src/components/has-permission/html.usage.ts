import { HasPermission } from "@krak-stack/auth/has-permission/html";
import type { Html } from "effect/ui/html";

export const publishControl = (
  h: Html.H<never>,
  permissions: ReadonlyArray<string>,
  label: string,
) =>
  HasPermission(h, {
    props: { permission: "report:publish", permissions },
    slots: { content: h.p.children(label) },
  });
