import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { Component } from "effect/ui";
import { Loader2 } from "lucide-react";
import { useAuth } from "../auth-provider/react.js";
import {
  adminUserBanFormBehaviours,
  adminUserBanFormLabels,
  adminUserBanFormOptions,
  AdminUserBanFormMessage as Message,
  SaveAdminUserBan,
} from "./index.js";
import type { AdminUserBanFormProps } from "./schema.js";

export type { AdminUserBanFormProps } from "./schema.js";

const Model = React.component(adminUserBanFormOptions)
  .make(adminUserBanFormBehaviours)
  .pipe(Component.provide(SaveAdminUserBan.live));

export function AdminUserBanForm({
  onClose,
  onSaved,
  ...props
}: AdminUserBanFormProps & {
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const locale = useKrakstackLocale(props.locale ?? auth?.locale);
  const labels = adminUserBanFormLabels(locale);
  const m = labels[props.action];
  const { model, send } = React.useView(
    Model,
    { ...props, baseUrl: props.baseUrl ?? auth?.baseUrl },
    {
      onEmit: (event) => (event._tag === "Saved" ? onSaved() : onClose()),
    },
  );
  const { pending, error } = model;

  return (
    <form
      className="grid gap-6"
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        send(Message.Submitted());
      }}
    >
      {error !== null && <FieldError>{error || m.error}</FieldError>}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => send(Message.Dismissed())}
        >
          {labels.cancel}
        </Button>
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending && (
            <Loader2
              aria-hidden="true"
              className="animate-spin"
              data-icon="inline-start"
            />
          )}
          {m.submit}
        </Button>
      </div>
    </form>
  );
}
