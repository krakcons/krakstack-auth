import { ApiKeyFormLive, ApiKeyFormEvent } from "@krak-stack/auth/api-key-form/html";
import type { Html } from "effect/ui/html";

export const example = <Msg>(
  h: Html.H<Msg>,
  userId: string,
  onSubmit: (event: Extract<typeof ApiKeyFormEvent.Type, { _tag: "Submit" }>) => Msg,
) => ApiKeyFormLive(h, {
  props: { scope: "user", ownerId: userId },
  onEmit: (event) => event._tag === "Submit" ? onSubmit(event) : undefined,
});
