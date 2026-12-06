import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Effect, Redacted, Schema } from "effect";
import { Component } from "effect/ui";
import { Loader2 } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getOAuthAuthorizationQuery } from "../../oauth/authorization.js";
import { AuthCodeInput } from "../auth-code-input/react.js";
import { BackButton } from "../back-button/react.js";
import { backToSignIn } from "../back-button/index.js";
import { useAuth } from "../auth-provider/react.js";
import { useRefreshAuthSession } from "../auth-provider/view.js";
import { getRedirectTarget, navigateTarget } from "../auth-form-shared.js";
import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { twoFactorClasses as classes } from "./classes.js";
import {
  resolveTwoFactorLocale,
  resolveTwoFactorMessages,
  RunTwoFactor,
  twoFactorBehaviours,
  twoFactorCodeLabel,
  TwoFactorMessage,
  twoFactorOptions,
} from "./index.js";
import type { TwoFactorPageProps } from "./schema.js";

const TwoFactorModel = React.component(twoFactorOptions).make(twoFactorBehaviours);
const bindTwoFactor = (refreshSession: ReturnType<typeof useRefreshAuthSession>) =>
  TwoFactorModel.pipe(
    Component.provide(
      RunTwoFactor.layer(() =>
        refreshSession().pipe(
          Effect.match({ onSuccess: () => true, onFailure: () => false }),
        ),
      ),
    ),
  );

type TwoFactorProps = Omit<TwoFactorPageProps, "oauthQuery">;

export const TwoFactor = (props: TwoFactorProps) => {
  const auth = useAuth();
  const baseUrl = props.baseUrl ?? auth?.baseUrl;
  return <ScopedTwoFactor key={baseUrl} {...props} baseUrl={baseUrl} />;
};

const ScopedTwoFactor = (props: TwoFactorProps) => {
  const auth = useAuth();
  const { baseUrl } = props;
  const refreshSession = useRefreshAuthSession(baseUrl);
  const component = React.useCommandBinding(refreshSession, bindTwoFactor);
  const currentLocale = resolveTwoFactorLocale(
    useKrakstackLocale(props.locale ?? auth?.locale),
  );
  const navigate = useNavigate();
  const search = useRouterState({
    select: (state) => state.location.searchStr,
  });
  const oauthQuery = getOAuthAuthorizationQuery(search);
  const { model, send } = React.useView(
    component,
    {
      ...props,
      baseUrl,
      locale: currentLocale,
      oauthQuery: oauthQuery ? Redacted.make(oauthQuery) : undefined,
    },
    {
      onEmit: ({ redirectTo, fromResponse }) => {
        void navigateTarget(
          fromResponse
            ? redirectTo
            : getRedirectTarget(search, props.defaultRedirectTo),
          navigate,
        );
      },
    },
  );
  const copy = resolveTwoFactorMessages(props, currentLocale);
  const id = useId();
  const backup = model.mode === "backup";
  const codeLabel = twoFactorCodeLabel(model.mode, copy);
  const codeError =
    model.issue === "invalid" || model.issue === "badCode"
      ? copy[model.issue]
      : undefined;

  return (
    <Card className={classes.root}>
      <CardHeader>
        <BackButton
          label={backToSignIn[currentLocale]}
          link={<a href={props.signInHref ?? "/sign-in"} />}
        />
        <CardTitle className={classes.title}>{copy.title}</CardTitle>
        <CardDescription>{copy[model.mode]}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className={classes.form}
          noValidate
          aria-busy={model.pending}
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            const data = new FormData(event.currentTarget);
            send(
              TwoFactorMessage.Submitted({
                fields: Redacted.make({
                  code: Schema.decodeUnknownSync(Schema.String)(
                    data.get("code") ?? "",
                  ),
                  trustDevice: data.has("trustDevice"),
                }),
              }),
            );
          }}
        >
          {backup ? (
            <Field data-invalid={Boolean(codeError)}>
              <FieldLabel htmlFor={`${id}-code`}>{codeLabel}</FieldLabel>
              <Input
                id={`${id}-code`}
                name="code"
                autoComplete="one-time-code"
                inputMode="text"
                required
                aria-invalid={Boolean(codeError)}
                aria-describedby={codeError ? `${id}-error` : undefined}
              />
              {codeError && (
                <FieldError id={`${id}-error`}>{codeError}</FieldError>
              )}
            </Field>
          ) : (
            <AuthCodeInput
              key={model.mode}
              name="code"
              label={codeLabel}
              error={codeError}
            />
          )}
          <Field orientation="horizontal">
            <Checkbox
              id={`${id}-trust`}
              name="trustDevice"
              checked={model.trustDevice}
              onCheckedChange={(checked) =>
                send(TwoFactorMessage.TrustChanged({ checked }))
              }
            />
            <FieldLabel htmlFor={`${id}-trust`}>{copy.trust}</FieldLabel>
          </Field>
          {model.issue && !codeError && (
            <p role="alert" className={classes.error}>
              {copy[model.issue]}
            </p>
          )}
          {model.mode === "email" && model.emailSent && (
            <p role="status" className={classes.status}>
              {copy.sent}
            </p>
          )}
          <div className={classes.actions}>
            <Button type="submit" disabled={model.pending}>
              {model.pending && (
                <Loader2
                  aria-hidden="true"
                  className="animate-spin"
                  data-icon="inline-start"
                />
              )}
              {copy.submit}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={model.pending}
              onClick={() => send(TwoFactorMessage.SendEmail({}))}
            >
              {copy.sendEmail}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={model.pending}
              onClick={() =>
                send(
                  TwoFactorMessage.ModeChanged({
                    mode: backup ? "totp" : "backup",
                  }),
                )
              }
            >
              {backup ? copy.useTotp : copy.useBackup}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
