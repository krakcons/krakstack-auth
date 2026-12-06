import { Schema } from "effect";
import { Component } from "effect/ui";
import { LoaderCircle } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordInput } from "../password-input/react.js";
import { Input } from "@/components/ui/input";
import { BackButton } from "../back-button/react.js";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { passwordResetClasses } from "./classes.js";
import {
  getPasswordResetForm,
  passwordResetBehaviours,
  passwordResetOptions,
  passwordResetSubmission,
  RunPasswordReset,
  type PasswordResetEvent,
} from "./index.js";
import type { PasswordResetPageProps } from "./schema.js";

export const makePasswordResetModel = (layer = RunPasswordReset.live) =>
  React.component(passwordResetOptions)
    .make(passwordResetBehaviours)
    .pipe(Component.provide(layer));

const liveModel = makePasswordResetModel();
type ReactFormProps = PasswordResetPageProps & {
  component?: ReturnType<typeof makePasswordResetModel>;
  onEmit?: (event: PasswordResetEvent) => void;
  onLinkSent?: (email: string, sentAt: number) => void;
  getRedirectTo?: (email: string) => string;
};

export const PasswordResetForm = ({
  component = liveModel,
  onEmit,
  onLinkSent,
  getRedirectTo,
  ...props
}: ReactFormProps) => {
  const { model, send } = React.useView(component, props, onEmit ? { onEmit } : {});
  const lastSentAt = useRef(model.sentAt);
  useEffect(() => {
    if (model.sentAt === undefined || model.sentAt === lastSentAt.current) return;
    lastSentAt.current = model.sentAt;
    onLinkSent?.(model.email, model.sentAt);
  }, [model.email, model.sentAt, onLinkSent]);
  const locale = props.locale ?? "en";
  const form = getPasswordResetForm(model, props, locale);
  const classes = { ...passwordResetClasses, ...props.classes };
  const id = useId();
  const isPassword = model.step === "reset";
  const fieldError = isPassword ? form.passwordError : form.emailError;
  return (
    <Card className={classes.root} aria-labelledby={`${id}-title`}>
      <CardHeader>
        <BackButton label={form.back} link={<a href={props.signInHref ?? "/sign-in"} />} />
        <CardTitle id={`${id}-title`} className={classes.title} role="heading" aria-level={2}>
          {form.title}
        </CardTitle>
        <CardDescription>
          {form.description}
          {form.emailDescription && (
            <>
              <strong className={classes.address}>{form.emailDescription.email}</strong>
              {form.emailDescription.after}
            </>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {model.step === "complete" ? (
          <p role="status" className={classes.hint}>
            {form.status}
          </p>
        ) : (
          <form
            className={classes.form}
            noValidate
            aria-busy={model.pending}
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              const data = new FormData(event.currentTarget);
              const field = (name: string) => {
                const value = data.get(name);
                return Schema.is(Schema.String)(value) ? value : "";
              };
              const fields = { email: field("email"), password: field("password") };
              const email = model.step === "confirmation" ? model.email : fields.email.trim();
              send(
                passwordResetSubmission(
                  fields,
                  locale,
                  isPassword ? undefined : getRedirectTo?.(email),
                ),
              );
            }}
          >
            {model.step !== "confirmation" && (isPassword ? (
              <PasswordInput
                id={`${id}-input`}
                name="password"
                label={form.password}
                autoComplete="new-password"
                error={fieldError}
                required
              />
            ) : (
              <Field data-invalid={Boolean(fieldError)}>
                <FieldLabel htmlFor={`${id}-input`}>{form.email}</FieldLabel>
                <Input
                  id={`${id}-input`}
                  name="email"
                  type="email"
                  autoComplete="email"
                  defaultValue={props.initialEmail}
                  required
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? `${id}-error` : undefined}
                />
                {fieldError && <FieldError id={`${id}-error`}>{fieldError}</FieldError>}
              </Field>
            ))}
            {form.status && (
              <p role="status" className={classes.hint}>
                {form.status}
              </p>
            )}
            {form.error && (
              <p role="alert" className={classes.error}>
                {form.error}
              </p>
            )}
            <Button
              type="submit"
              disabled={form.disabled}
              className={isPassword ? undefined : classes.action}
            >
              {model.pending && <LoaderCircle aria-hidden="true" className={classes.spinner} />}
              {form.button}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
};
