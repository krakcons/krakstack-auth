import { RegistryContext } from "@effect/atom-react";
import {
  defaultParseSearch,
  useNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { Cause, Effect, Option, Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, View } from "effect/ui";
import { Building2, KeyRound, Mail } from "lucide-react";
import { useContext, useEffect, useId, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AuthRedirectURLFromString } from "../../auth/schema.js";
import { getOAuthAuthorizationQuery } from "../../oauth/authorization.js";
import { AuthCodeInput } from "../auth-code-input/react.js";
import { BackButton } from "../back-button/react.js";
import { refreshAuthSession } from "../auth-provider/client.js";
import { notifyAuthChange } from "../auth-provider/events.js";
import {
  useKrakstackAuth,
  type KrakstackAuthContextValue,
} from "../auth-provider/react.js";
import { useStandaloneAuth } from "../auth-provider/view.js";
import { authHttpClient } from "../auth-client-api.js";
import {
  getRedirectTarget,
  getSearchParam,
  navigateTarget,
  useAuthFormOptions,
  type AuthFormProps,
} from "../auth-form-shared.js";
import { useModel } from "@krak-stack/registry/effect-ui-adapter/react";
import { emailDescription } from "../email-description.js";
import { googleLogoPaths } from "../google-logo.js";
import {
  getAuthReturnDestination,
  readLoginHint,
  resolveSignIn,
  writeLoginHint,
} from "../login-hint.js";
import {
  RunSignin,
  SigninMessage,
  getSigninForm,
  resolveSigninCopy,
  signinBehaviours,
  signinOptions,
  signinSubmission,
  type SigninAction,
} from "./index.js";
import { signinClasses as classes } from "./classes.js";
import type { SigninPageProps } from "./schema.js";

const SigninModel = Component.define(signinOptions)
  .make({
    ...signinBehaviours,
    view: () => View.text(""),
  })
  .pipe(Component.provide(RunSignin.live));

type SigninProps = AuthFormProps & { sso?: boolean | { label?: string } };

export const authMethodSearch = (
  searchString: string,
  method?: "password" | "emailOtp",
  email?: string,
) => {
  const search = new URLSearchParams(searchString);
  if (method) search.set("method", method);
  else search.delete("method");
  writeLoginHint(search, email ?? readLoginHint(search));
  return defaultParseSearch(search.toString());
};

export const resolveInitialAuthMethod = ({
  requestedMethod,
  lastLoginMethod,
  emailPassword,
  emailOtp,
}: {
  requestedMethod: string | null;
  lastLoginMethod: string | null | undefined;
  emailPassword: boolean;
  emailOtp: boolean;
}): "password" | "emailOtp" => {
  if (requestedMethod === "password" && emailPassword) return "password";
  if (requestedMethod === "emailOtp" && emailOtp) return "emailOtp";
  if (lastLoginMethod === "email" && emailPassword) return "password";
  if (lastLoginMethod === "email-otp" && emailOtp) return "emailOtp";
  return emailOtp ? "emailOtp" : "password";
};

export const getSigninSearch = (
  signinPathname: string,
  location: { pathname: string; searchStr: string },
) =>
  signinPathname.replace(/\/+$/, "") === location.pathname.replace(/\/+$/, "")
    ? location.searchStr
    : undefined;

const getOAuthAuthorizeTargetWithoutPromptLogin = (searchString: string) => {
  const query = getOAuthAuthorizationQuery(searchString);
  if (!query) return null;
  const search = new URLSearchParams(query);
  const prompts = search
    .get("prompt")
    ?.split(" ")
    .filter((prompt) => prompt && prompt !== "login");
  if (prompts?.length) search.set("prompt", prompts.join(" "));
  else search.delete("prompt");
  const next = search.toString();
  return `/api/auth/oauth2/authorize${next ? `?${next}` : ""}`;
};

export const getSocialRedirectTarget = (
  searchString: string,
  defaultRedirectTo = "/",
  origin = globalThis.window?.location.origin,
) => {
  const target =
    getOAuthAuthorizeTargetWithoutPromptLogin(searchString) ??
    getRedirectTarget(searchString, defaultRedirectTo);
  return origin
    ? Schema.decodeOption(AuthRedirectURLFromString(origin))(target).pipe(
        Option.map((url) => url.href),
        Option.getOrElse(() => origin),
      )
    : target;
};

export const getSocialSignInDestinations = (
  router: ReturnType<typeof useRouter>,
  defaultRedirectTo = "/",
  browserHref: string,
) => {
  const browserURL = Schema.decodeSync(AuthRedirectURLFromString())(
    browserHref,
  );
  const searchString = router.state.location.searchStr;
  const defaultTarget = getRedirectTarget("", defaultRedirectTo);
  const defaultURL = Schema.decodeSync(
    AuthRedirectURLFromString(browserURL.origin),
  )(defaultTarget);
  const defaultHref = Option.isSome(
    Schema.decodeOption(Schema.URLFromString)(defaultTarget),
  )
    ? defaultTarget
    : router.buildLocation({
        to: defaultURL.pathname,
        search: Object.fromEntries(defaultURL.searchParams),
        hash: defaultURL.hash.slice(1),
      }).publicHref;
  browserURL.searchParams.delete("error");
  return {
    callbackURL: getSocialRedirectTarget(
      searchString,
      defaultHref,
      browserURL.origin,
    ),
    errorCallbackURL: browserURL.href,
    oauthQuery: getOAuthAuthorizationQuery(searchString),
  };
};

export const Signin = (props: SigninProps) => {
  const router = useRouter();
  const auth = useKrakstackAuth();
  const [signinPathname] = useState(() => router.state.location.pathname);
  const search = useRouterState({
    select: (state) => getSigninSearch(signinPathname, state.location),
  });
  if (search === undefined) return null;
  return auth &&
    (props.baseUrl === undefined || props.baseUrl === auth.baseUrl) ? (
    <SessionAwareSignin
      {...props}
      search={search}
      signinPathname={signinPathname}
      auth={auth}
    />
  ) : (
    <StandaloneSignin
      {...props}
      search={search}
      signinPathname={signinPathname}
    />
  );
};

type AuthQueries = Pick<
  KrakstackAuthContextValue,
  "sessionResult" | "projectConfig" | "status" | "error"
>;
type RoutedSigninProps = SigninProps & {
  search: string;
  signinPathname: string;
};
const StandaloneSignin = (props: RoutedSigninProps) => {
  const { baseUrl } = useAuthFormOptions(props);
  const auth = useStandaloneAuth(baseUrl, props.search);
  return <SessionAwareSignin {...props} auth={auth} />;
};
const SessionAwareSignin = ({
  search,
  signinPathname,
  auth,
  ...props
}: RoutedSigninProps & { auth: AuthQueries }) => {
  const router = useRouter();
  const { baseUrl, labels } = useAuthFormOptions(props);
  const { sessionResult } = auth;
  const oauth = getOAuthAuthorizationQuery(search);
  const session = AsyncResult.getOrElse(sessionResult, () => null);
  const { emailHint, needsSignIn, returnTo } = resolveSignIn({
    user: session?.user,
    search,
    returnTo: getRedirectTarget(search, props.defaultRedirectTo),
  });
  const defaultReturn = getAuthReturnDestination(
    props.defaultRedirectTo ?? "/",
  )?.withoutEmail;
  const continueHref = [returnTo, defaultReturn].find((href) => {
    if (!href) return false;
    const path = href.split(/[?#]/, 1)[0];
    return (
      path !== signinPathname && !path?.replace(/\/+$/, "").endsWith("/sign-in")
    );
  });
  const redirectTo = !oauth && !needsSignIn ? continueHref : undefined;
  useEffect(() => {
    if (
      redirectTo &&
      getSigninSearch(signinPathname, router.state.location) === search
    )
      window.location.replace(redirectTo);
  }, [redirectTo, router, search, signinPathname]);
  const [signOutStatus, setSignOutStatus] = useState<
    "idle" | "pending" | "failed"
  >("idle");
  const signOut = () => {
    setSignOutStatus("pending");
    void Effect.runPromise(
      authHttpClient(baseUrl).pipe(
        Effect.flatMap((client) => client.auth.signOut({ payload: {} })),
        Effect.tap(() =>
          Effect.sync(() => {
            notifyAuthChange();
            window.location.reload();
          }),
        ),
      ),
    ).catch(() => setSignOutStatus("failed"));
  };
  if (auth.status === "loading") return null;
  if (auth.status === "error") throw auth.error;
  if (oauth) return <SigninForm {...props} search={search} auth={auth} />;
  if (
    AsyncResult.isFailure(sessionResult) &&
    Option.isNone(sessionResult.previousSuccess)
  )
    throw Cause.squash(sessionResult.cause);
  if (AsyncResult.isInitial(sessionResult)) return null;
  if (redirectTo) return null;
  if (!session || !needsSignIn || !emailHint)
    return (
      <SigninForm
        {...props}
        search={search}
        initialHint={emailHint}
        auth={auth}
      />
    );

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle role="heading" aria-level={1}>
          {labels.switch_account}
        </CardTitle>
        <CardDescription>
          {emailDescription(
            labels.switch_account_description,
            session.user.email,
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {signOutStatus === "failed" && (
          <p role="alert" className={classes.error}>
            {labels.switch_account_error}
          </p>
        )}
        <Button disabled={signOutStatus === "pending"} onClick={signOut}>
          {labels.switch_account}
        </Button>
        {continueHref && (
          <a
            href={continueHref}
            className={buttonVariants({ variant: "outline" })}
          >
            {labels.switch_account_continue}
          </a>
        )}
      </CardContent>
    </Card>
  );
};

const defaultMethods = { emailPassword: true, emailOtp: true, google: true };

const SigninForm = (
  props: SigninProps & {
    search: string;
    initialHint?: string | undefined;
    auth: AuthQueries;
  },
) => {
  const { search } = props;
  const registry = useContext(RegistryContext);
  const { baseUrl, currentLocale: locale } = useAuthFormOptions(props);
  const { projectConfig } = props.auth;
  const router = useRouter();
  const navigate = useNavigate();
  const projectId = getSearchParam(search, "projectId") ?? undefined;
  const clientId = getSearchParam(search, "client_id") ?? undefined;
  const methods = projectConfig?.authOptions ?? defaultMethods;
  const requestedMethod = getSearchParam(search, "method");
  const oauthQuery = getOAuthAuthorizationQuery(search);
  const social =
    globalThis.location &&
    getSocialSignInDestinations(
      router,
      props.defaultRedirectTo,
      globalThis.location.href,
    );
  const modelProps: SigninPageProps = {
    baseUrl,
    locale,
    search,
    projectId,
    clientId,
    methods,
    organizationSlug: getSearchParam(search, "organization") ?? undefined,
    initialEmail:
      readLoginHint(new URLSearchParams(search)) || props.initialHint || "",
    initialMethod:
      requestedMethod === "password" || requestedMethod === "emailOtp"
        ? requestedMethod
        : undefined,
    defaultRedirectTo: getRedirectTarget(search, props.defaultRedirectTo),
    oauthQuery: oauthQuery ? Redacted.make(oauthQuery) : undefined,
    socialCallbackURL: social?.callbackURL,
    errorCallbackURL: social?.errorCallbackURL,
    ssoLabel: typeof props.sso === "object" ? props.sso.label : undefined,
  };
  const { model, send } = useModel(SigninModel, modelProps, {
    onEmit: (event) => {
      if (event._tag === "StepChanged") {
        void navigate({
          to: "/sign-in",
          search: authMethodSearch(search, event.method, event.email),
          replace: true,
        });
      } else if (event.authenticated) {
        // Refresh session state for SDK consumers before navigating.
        void Effect.runPromise(refreshAuthSession(registry, baseUrl))
          .then(() => navigateTarget(event.href, navigate))
          .catch(console.error);
      } else {
        if (event.href.startsWith("/2fa?")) void navigate({ href: event.href });
        else void navigateTarget(event.href, navigate);
      }
    },
  });
  const id = useId();
  const form = getSigninForm(model, methods, modelProps, locale);
  const { control } = form;
  const text = resolveSigninCopy(locale);
  const { step } = model;
  const button = (
    { intent, label, variant, disabled, lastUsed }: SigninAction,
    className?: string,
  ) => {
    const Icon =
      intent === "sendCode"
        ? Mail
        : intent === "choosePassword"
          ? KeyRound
          : intent === "sso"
            ? Building2
            : undefined;
    return (
      <Button
        key={intent}
        type="submit"
        name="intent"
        value={intent}
        variant={variant}
        disabled={disabled}
        className={lastUsed ? "border-primary relative" : className}
      >
        {Icon && <Icon aria-hidden="true" />}
        {intent === "google" && (
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
            {googleLogoPaths.map((path) => (
              <path key={path.fill} {...path} />
            ))}
          </svg>
        )}
        {label}
        {lastUsed && <span className={classes.lastUsed}>{text.lastUsed}</span>}
      </Button>
    );
  };
  return (
    <section className={classes.root} aria-labelledby={`${id}-title`}>
      <header className={classes.header}>
        {step !== "email" && (
          <BackButton
            label={text.back}
            disabled={model.pending}
            onClick={() => send(SigninMessage.Back())}
          />
        )}
        <h2 id={`${id}-title`} className={classes.title}>
          {text.title}
        </h2>
        <p className={classes.description}>
          {step === "email" ? (
            text.description
          ) : (
            <>
              {text.signingInAs}{" "}
              <strong className="font-semibold">{model.email}</strong>
            </>
          )}
        </p>
      </header>
      <form
        className={classes.form}
        noValidate
        aria-busy={model.pending}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(
            event.currentTarget,
            event.nativeEvent.submitter,
          );
          const message = signinSubmission(
            form,
            Object.fromEntries(data),
            locale,
          );
          if (message) send(message);
        }}
      >
        {control?.kind === "email" && (
          <Field data-invalid={control.invalid}>
            <FieldLabel htmlFor={`${id}-email`}>{control.label}</FieldLabel>
            <Input
              id={`${id}-email`}
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={control.value}
              key={control.value}
              required
              aria-invalid={control.invalid}
            />
          </Field>
        )}
        {control?.kind === "password" && (
          <div className="flex flex-col gap-2">
            <Field>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor={`${id}-password`}>
                  {control.label}
                </FieldLabel>
                {button(control.action, "ms-auto h-auto p-0 text-xs")}
              </div>
              <Input
                id={`${id}-password`}
                type="password"
                name="password"
                autoComplete="current-password"
                required
              />
            </Field>
          </div>
        )}
        {control?.kind === "code" && (
          <div className="flex flex-col gap-2">
            <AuthCodeInput
              key={control.revision}
              name="otp"
              label={control.label}
            />
            <p className={classes.description}>{control.hint}</p>
            {button(control.action)}
          </div>
        )}
        {form.error && (
          <p role="alert" className={classes.error}>
            {form.error}
          </p>
        )}
        {form.primary && <div>{button(form.primary)}</div>}
        {form.separator && (
          <div className={classes.divider}>{form.separator}</div>
        )}
        {form.choices.length > 0 && (
          <div className={classes.methods}>
            {form.choices.map((choice) => button(choice))}
          </div>
        )}
        {form.noMethods && (
          <p className={classes.description}>{text.noMethods}</p>
        )}
      </form>
    </section>
  );
};
