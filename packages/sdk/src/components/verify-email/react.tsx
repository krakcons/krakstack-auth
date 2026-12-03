import { RegistryContext } from "@effect/atom-react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Effect, Redacted } from "effect";
import { Component, View } from "effect/ui";
import { useContext, useId } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AuthCodeInput } from "../auth-code-input/react.js";
import { BackButton } from "../back-button/react.js";
import { refreshAuthSession } from "../auth-provider/client.js";
import {
  getRedirectTarget,
  navigateTarget,
  useAuthFormOptions,
} from "../auth-form-shared.js";
import { useModel } from "@krak-stack/registry/effect-ui-adapter/react";
import { readLoginHint } from "../login-hint.js";
import { verifyEmailClasses as classes } from "./classes.js";
import {
  RunEmailVerification,
  VerifyEmailMessage,
  verifyEmailBehaviours,
  verifyEmailMessages,
  verifyEmailOptions,
} from "./index.js";
import type { VerifyEmailProps } from "./schema.js";

const VerifyEmailModel = Component.define(verifyEmailOptions)
  .make({
    ...verifyEmailBehaviours,
    view: () => View.text(""),
  })
  .pipe(Component.provide(RunEmailVerification.live));

export const VerifyEmail = (props: VerifyEmailProps) => {
  const registry = useContext(RegistryContext);
  const { baseUrl, currentLocale } = useAuthFormOptions(props);
  const navigate = useNavigate();
  const search = useRouterState({
    select: (state) => state.location.searchStr,
  });
  const copy = verifyEmailMessages[currentLocale];
  const id = useId();
  const { model, send } = useModel(
    VerifyEmailModel,
    { ...props, baseUrl, locale: currentLocale },
    {
      onEmit: () => {
        void Effect.runPromise(refreshAuthSession(registry, baseUrl))
          .then(() =>
            navigateTarget(
              getRedirectTarget(search, props.defaultRedirectTo),
              navigate,
            ),
          )
          .catch(console.error);
      },
    },
  );
  const invalidEmail = model.issue === "invalidEmail";
  const invalidCode = model.issue === "invalidCode";
  return (
    <Card className={classes.root}>
      <CardHeader>
        <BackButton label={copy.back} link={<Link to="/sign-in" />} />
        <CardTitle className={classes.title}>{copy.title}</CardTitle>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className={classes.form}
          noValidate
          aria-busy={model.pending}
          onSubmit={(event) => {
            event.preventDefault();
            const native = event.nativeEvent;
            const data = new FormData(
              event.currentTarget,
              native instanceof SubmitEvent ? native.submitter : undefined,
            );
            send(
              VerifyEmailMessage.Submitted({
                action: data.get("action") === "resend" ? "resend" : "verify",
                fields: Redacted.make({
                  email: String(data.get("email") ?? ""),
                  otp: String(data.get("otp") ?? ""),
                }),
              }),
            );
          }}
        >
          <Field data-invalid={invalidEmail}>
            <FieldLabel htmlFor={`${id}-email`}>{copy.email}</FieldLabel>
            <Input
              id={`${id}-email`}
              name="email"
              type="email"
              autoComplete="email"
              required
              defaultValue={readLoginHint(new URLSearchParams(search))}
              aria-invalid={invalidEmail}
              aria-describedby={invalidEmail ? `${id}-email-error` : undefined}
            />
            {invalidEmail && (
              <FieldError id={`${id}-email-error`}>
                {copy.invalidEmail}
              </FieldError>
            )}
          </Field>
          <AuthCodeInput
            name="otp"
            label={copy.code}
            error={invalidCode ? copy.invalidCode : undefined}
          />
          {model.issue && !invalidEmail && !invalidCode && (
            <p role="alert" className="text-destructive text-sm">
              {copy[model.issue]}
            </p>
          )}
          {model.resent && (
            <p role="status" className={classes.status}>
              {copy.resent}
            </p>
          )}
          <div className={classes.actions}>
            <Button type="submit" disabled={model.pending}>
              {copy.submit}
            </Button>
            <Button
              type="submit"
              name="action"
              value="resend"
              variant="ghost"
              disabled={model.pending}
            >
              {copy.resend}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
