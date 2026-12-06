import { ApiKeysTableLive } from "@krak-stack/auth/api-keys-table/html";
import type { Html } from "effect/ui/html";

export const example = (h: Html.H<never>, userId: string) =>
  ApiKeysTableLive(h, { props: { scope: "user", ownerId: userId } });
