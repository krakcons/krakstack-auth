import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { AsyncResult } from "effect/reactivity";
import { Redacted, Schema } from "effect";
import { Component } from "effect/ui";
import { useCallback, useId } from "react";
import { AppWindow, Building2, TriangleAlert, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FieldLabel } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./appearance.js";
import {
  accountDeletionBehaviours,
  accountDeletionLayers,
  accountDeletionOptions,
  canDeleteAccount,
  isConfirmed,
} from "./account-deletion/index.js";
import { AccountDeletionMessage as Message } from "./account-deletion/schema.js";
import { PasswordInput } from "./password-input/react.js";
import { useRefreshOnAuthChange } from "./use-refresh-on-auth-change.js";

const DeletionModel = React.component(accountDeletionOptions)
  .make(accountDeletionBehaviours)
  .pipe(Component.provide(accountDeletionLayers));

export type AccountDeletionLabels = Record<
  | "title"
  | "description"
  | "projects"
  | "organizations"
  | "retention"
  | "missing"
  | "owner"
  | "admin"
  | "confirm"
  | "password"
  | "error"
  | "loadError"
  | "cancel"
  | "submit"
  | "done"
  | "complete",
  string
>;

type Props = {
  baseUrl?: string | undefined;
  userId: string;
  labels: AccountDeletionLabels;
  onClose: () => void;
  onDeleted: () => void;
};

export const AccountDeletionDialog = (props: Props) => (
  <ScopedDeletionDialog
    key={JSON.stringify([props.baseUrl, props.userId])}
    {...props}
  />
);

const ScopedDeletionDialog = (props: Props) => {
  const confirmationId = useId();
  const projectsId = useId();
  const organizationsId = useId();
  const { model, queries, send } = React.useView(
    DeletionModel,
    { baseUrl: props.baseUrl, userId: props.userId },
    {
      onEmit: (event) =>
        event._tag === "Deleted" ? props.onDeleted() : props.onClose(),
    },
  );
  useRefreshOnAuthChange(useCallback(() => send(Message.Refresh()), [send]));
  const result = queries?.plan ?? AsyncResult.initial();
  const plan = AsyncResult.getOrElse(result, () => null);
  const completed = model.status === "complete";
  const blockedByOrganizations = (plan?.organizations.length ?? 0) > 0;
  const busy = model.status === "pending";
  const disabled =
    !canDeleteAccount(result) || !isConfirmed(model.confirmation) || busy;
  const labels = props.labels;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) send(Message.Close());
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{labels.title}</DialogTitle>
          <DialogDescription>
            {completed ? labels.complete : labels.description}
          </DialogDescription>
        </DialogHeader>
        {completed ? (
          <Button onClick={() => send(Message.Close())}>{labels.done}</Button>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (disabled) return;
              const form = event.currentTarget;
              const password = new FormData(form).get("password");
              form.reset();
              send(
                Message.Submit({
                  password: Redacted.make(
                    Schema.is(Schema.String)(password) ? password : "",
                  ),
                  confirmation: model.confirmation,
                }),
              );
            }}
          >
            {plan ? (
              <>
                {plan.projects.length ? (
                  <section aria-labelledby={projectsId} className="space-y-2">
                    <h3
                      id={projectsId}
                      className="text-muted-foreground text-xs font-medium"
                    >
                      {labels.projects}{" "}
                      <span className="ml-1 tabular-nums">
                        {plan.projects.length}
                      </span>
                    </h3>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {plan.projects.map((project) => (
                        <li key={project.id}>
                          <Card size="sm" className="h-full py-3 shadow-none">
                            <CardContent className="flex items-center gap-3 px-3">
                              <span className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                                <AppWindow
                                  aria-hidden="true"
                                  className="size-4"
                                />
                              </span>
                              <span className="min-w-0 flex-1 text-sm font-medium break-words">
                                {project.name}
                              </span>
                              {!project.ready ? (
                                <span
                                  title={labels.missing}
                                  className="text-muted-foreground shrink-0"
                                >
                                  <TriangleAlert
                                    aria-hidden="true"
                                    className="size-4"
                                  />
                                  <span className="sr-only">
                                    {labels.missing}
                                  </span>
                                </span>
                              ) : null}
                            </CardContent>
                          </Card>
                        </li>
                      ))}
                    </ul>
                    {plan.projects.some((project) => !project.ready) ? (
                      <p
                        role="status"
                        className="text-muted-foreground text-xs"
                      >
                        {labels.missing}
                      </p>
                    ) : null}
                  </section>
                ) : null}
                {plan.organizations.length ? (
                  <section
                    aria-labelledby={organizationsId}
                    className="space-y-2"
                  >
                    <h3
                      id={organizationsId}
                      className="text-destructive text-xs font-medium"
                    >
                      {labels.organizations}{" "}
                      <span className="ml-1 tabular-nums">
                        {plan.organizations.length}
                      </span>
                    </h3>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {plan.organizations.map((organization) => (
                        <li key={organization.id}>
                          <Card
                            size="sm"
                            className="bg-destructive/5 ring-destructive/20 h-full py-3 shadow-none"
                          >
                            <CardContent className="flex items-center gap-3 px-3">
                              <span className="bg-destructive/10 text-destructive flex size-9 shrink-0 items-center justify-center rounded-lg">
                                {organization.personal ? (
                                  <UserRound
                                    aria-hidden="true"
                                    className="size-4"
                                  />
                                ) : (
                                  <Building2
                                    aria-hidden="true"
                                    className="size-4"
                                  />
                                )}
                              </span>
                              <span className="min-w-0 text-sm font-medium break-words">
                                {organization.name}
                              </span>
                            </CardContent>
                          </Card>
                        </li>
                      ))}
                    </ul>
                    <p role="alert" className="text-destructive text-xs">
                      {labels.owner}
                    </p>
                  </section>
                ) : null}
                {plan.adminAccount ? (
                  <p role="alert" className="text-destructive text-sm">
                    {labels.admin}
                  </p>
                ) : null}
              </>
            ) : (
              <p role="status" className="text-muted-foreground text-sm">
                {labels.loadError}
              </p>
            )}
            {!blockedByOrganizations ? (
              <>
                <PasswordInput
                  name="password"
                  label={labels.password}
                  autoComplete="current-password"
                  disabled={busy}
                />
                <div className="flex flex-col gap-2">
                  <FieldLabel htmlFor={confirmationId}>
                    {labels.confirm}
                  </FieldLabel>
                  <Input
                    id={confirmationId}
                    value={model.confirmation}
                    autoComplete="off"
                    disabled={busy}
                    onChange={(event) =>
                      send(Message.Confirm({ value: event.target.value }))
                    }
                  />
                </div>
                {model.status === "failed" ? (
                  <p role="alert" className="text-destructive text-sm">
                    {labels.error}
                  </p>
                ) : null}
              </>
            ) : null}
            <p className="text-muted-foreground text-xs">{labels.retention}</p>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => send(Message.Close())}
              >
                {labels.cancel}
              </Button>
              {!blockedByOrganizations ? (
                <Button type="submit" variant="destructive" disabled={disabled}>
                  {labels.submit}
                </Button>
              ) : null}
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
