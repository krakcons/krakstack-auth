import { useModel } from "@krak-stack/registry/effect-ui-adapter/react";
import { useRouterState } from "@tanstack/react-router";
import { Redacted } from "effect";
import { Component, View } from "effect/ui";
import {
  Bot,
  BookOpen,
  Building2,
  CircleAlert,
  KeyRound,
  Mail,
  Pencil,
  UserRound,
} from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { AppBrand } from "../appearance.js";
import { useAuth } from "../auth-provider/react.js";
import {
  consentState,
  OAuthConsentMessage,
  oauthConsentBehaviours,
  oauthConsentLayers,
  oauthConsentOptions,
  readConsentAuthorization,
  resolveConsentMessages,
  type OAuthConsentMessages,
} from "./index.js";
import type { OAuthConsentProps } from "./schema.js";
import { consentClasses } from "./classes.js";

export type { OAuthConsentMessages } from "./index.js";

const ConsentModel = Component.define(oauthConsentOptions)
  .make({
    ...oauthConsentBehaviours,
    view: () => View.text(""),
  })
  .pipe(Component.provide(oauthConsentLayers));

const scopeIcons: Readonly<Record<string, typeof KeyRound>> = {
  "mcp:read": BookOpen,
  "mcp:write": Pencil,
  openid: UserRound,
  profile: UserRound,
  email: Mail,
};

const OrganizationOption = ({
  label,
  slug,
  image,
}: {
  label: string;
  slug: string;
  image: string;
}) => (
  <AppBrand
    label={label}
    subtitle={slug}
    icon={Building2}
    imageSrc={image}
    classNames={{ visual: "size-7", image: "object-contain" }}
  />
);

export const OAuthConsent = ({
  baseUrl,
  locale,
  authorization,
  messages,
  classes: classOverrides,
}: Omit<OAuthConsentProps, "messages"> & {
  readonly messages?: Partial<OAuthConsentMessages>;
}) => {
  const auth = useAuth();
  const classes = consentClasses(classOverrides);
  const search = useRouterState({
    select: (state) => state.location.searchStr,
  });
  const { description: describe, ...overrides } = messages ?? {};
  const props: OAuthConsentProps = {
    baseUrl: baseUrl ?? auth?.baseUrl,
    authorization: authorization ?? readConsentAuthorization(search),
    locale: locale ?? auth?.locale ?? "en",
    messages: overrides,
  };
  const { model, send } = useModel(ConsentModel, props, {
    onEmit: ({ url }) => window.location.assign(Redacted.value(url)),
  });
  const copy = resolveConsentMessages(
    props.locale ?? "en",
    props.messages,
    describe,
  );
  const {
    request,
    decision,
    context,
    items,
    selectedOrganization,
    loading,
    pending,
  } = consentState(model, props);
  const id = useId();
  const email = context?.email;
  const clientName = context?.clientName ?? request?.clientId ?? "";
  const description = copy.description(
    email ? { clientName, email } : { clientName },
  );
  const emailStart = email ? description.lastIndexOf(email) : -1;
  const permissions =
    request?.scopes.filter((scope) => scope !== "offline_access") ?? [];
  const notice = [
    request?.scopes.includes("offline_access") && copy.backgroundAccess,
    copy.notice,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <Card className="w-full max-w-md rounded-2xl shadow-sm">
      <CardHeader className="items-center gap-3 text-center">
        <div className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-2xl">
          <Bot className="size-6" aria-hidden="true" />
        </div>
        <CardTitle className="text-xl">{copy.title}</CardTitle>
        <CardDescription aria-busy={loading} className="min-w-0 text-pretty">
          {!request ? (
            copy.invalidRequest
          ) : loading ? (
            <span
              className="flex h-10 flex-col items-center justify-center gap-2"
              aria-hidden="true"
            >
              <Skeleton className="h-3 w-3/4 motion-reduce:animate-none" />
              <Skeleton className="h-3 w-1/2 motion-reduce:animate-none" />
            </span>
          ) : email && emailStart >= 0 ? (
            <>
              {description.slice(0, emailStart)}
              <strong className="font-semibold">{email}</strong>
              {description.slice(emailStart + email.length)}
            </>
          ) : (
            description
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {request?.organizationRequired && (
          <Field aria-busy={loading}>
            <FieldLabel htmlFor={id}>{copy.organizationLabel}</FieldLabel>
            <Select
              items={items}
              value={selectedOrganization?.value ?? null}
              disabled={loading || items.length === 0 || pending}
              onValueChange={(value) => {
                if (value) send(OAuthConsentMessage.Selected({ id: value }));
              }}
            >
              <SelectTrigger
                id={id}
                aria-describedby={`${id}-notice`}
                className="min-h-12 w-full"
              >
                <SelectValue
                  render={<div />}
                  className="min-w-0"
                  placeholder={copy.organizationPlaceholder}
                >
                  {selectedOrganization && (
                    <OrganizationOption {...selectedOrganization} />
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectGroup>
                  {items.map((item) => (
                    <SelectItem
                      key={item.value}
                      value={item.value}
                      label={item.label}
                    >
                      <OrganizationOption {...item} />
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <FieldDescription id={`${id}-notice`}>
              {loading || items.length > 0
                ? copy.organizationNotice
                : copy.organizationUnavailable}
            </FieldDescription>
          </Field>
        )}
        {request?.organizationRequired && permissions.length > 0 && (
          <Separator className="my-1" />
        )}
        {permissions.length > 0 && (
          <div className={classes.permissions}>
            <p className="text-sm font-medium">{copy.requestedScopes}</p>
            <ul className={classes.permissionList}>
              {permissions.map((scope) => {
                const permission = copy.permissions[scope];
                const Icon = Object.hasOwn(scopeIcons, scope)
                  ? scopeIcons[scope]
                  : KeyRound;
                const title = permission?.title ?? scope;
                const verbEnd =
                  scope === "mcp:read" || scope === "mcp:write"
                    ? title.search(/\s/)
                    : -1;
                return (
                  <li key={scope} className={classes.permission}>
                    <Icon
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <div className={classes.permissionContent}>
                      <p className="text-sm">
                        {verbEnd > 0 ? (
                          <>
                            <strong className="font-semibold">
                              {title.slice(0, verbEnd)}
                            </strong>
                            {title.slice(verbEnd)}
                          </>
                        ) : (
                          title
                        )}
                      </p>
                      {permission?.description && (
                        <p className={classes.permissionDescription}>
                          {permission.description}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex-col gap-2">
        {notice && <p className={classes.notice}>{notice}</p>}
        {decision?.phase === "failed" && (
          <p
            role="alert"
            className="text-destructive mb-1 flex w-full items-start gap-2 text-sm"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            {copy.error}
          </p>
        )}
        <Button
          type="button"
          disabled={
            !request ||
            pending ||
            (request.organizationRequired && (loading || !selectedOrganization))
          }
          onClick={() => send(OAuthConsentMessage.Submitted({ accept: true }))}
          className="w-full"
        >
          {copy.allow}
        </Button>
        <Button
          type="button"
          disabled={!request || pending}
          variant="ghost"
          onClick={() => send(OAuthConsentMessage.Submitted({ accept: false }))}
          className="w-full"
        >
          {copy.deny}
        </Button>
      </CardFooter>
    </Card>
  );
};
