import { Button } from "@/components/effectcn/button";
import { FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { CopyValue } from "@krak-stack/registry/copy-value/html";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import {
  ChevronDown,
  KeyRound,
  Link,
  ShieldCheck,
} from "@krak-stack/registry/lucide-effect";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Collapsible, Field } from "effect/ui/kit";
import {
  AuthProviderState,
  GetActiveAuthOrganization,
  type AuthProviderSharedState,
} from "../auth-provider/index.js";
import { organizationScope } from "../organization-scope.js";
import { ssoCardClasses as card } from "./classes.js";
import {
  organizationSecuritySettingsBehaviours,
  organizationSecuritySettingsOptions,
  ssoCopy,
  ssoLayers,
  ssoScope,
  ssoSectionOpen,
  ssoSubmission,
} from "./index.js";
import {
  Message,
  OrganizationSecuritySettingsPropsSchema,
  SsoOperation,
  type SsoSection,
} from "./schema.js";

export type { OrganizationSecuritySettingsProps } from "./schema.js";

const authSession = (auth?: AuthProviderSharedState) =>
  auth
    ? AsyncResult.getOrElse(
        AsyncResult.map(auth.session, Redacted.value),
        () => null,
      )
    : null;

const Settings = Html.component(organizationSecuritySettingsOptions)
  .make({
    ...organizationSecuritySettingsBehaviours,
    view: (h, model) => {
      const m = ssoCopy(h.props);
      const { connection } = model;
      if (connection === undefined)
        return model.loadFailed
          ? h.p.attr("role", "alert").children(m.sso_load_error())
          : h.p.attr("role", "status").children(m.sso_loading());
      const busy = model.pending !== undefined;
      const enabled = model.optimisticEnabled ?? connection?.enabled ?? false;
      const request = (operation: typeof SsoOperation.Type) =>
        Message.Requested({ operation });
      const action = (
        label: string,
        onPress: typeof Message.Type,
        variant: "default" | "outline" | "destructive" = "outline",
        disabled = busy,
      ) =>
        Button(h, {
          variant,
          onPress,
          props: { type: "button", disabled },
        }).children(label);
      const error =
        model.failed &&
        h.p
          .attr("role", "alert")
          .class("text-destructive text-sm")
          .children(m.sso_action_error());
      if (model.confirmingRemoval)
        return h.section
          .class("grid gap-4")
          .children(
            h.h3.class("font-medium").children(m.sso_remove_title()),
            h.p
              .class("text-muted-foreground text-sm")
              .children(m.sso_remove_warning()),
            error,
            h.div
              .class("flex flex-wrap justify-end gap-2")
              .children(
                action(m.sso_cancel(), Message.ConfirmRemoval({ open: false })),
                action(
                  m.sso_remove_confirm(),
                  request(SsoOperation.Remove()),
                  "destructive",
                ),
              ),
          );
      const field = (
        name: string,
        label: string,
        value: string,
        disabled = false,
        secret = false,
      ) =>
        Field(h, {
          key: name,
          props: { disabled: busy || disabled },
          view: (parts) =>
            FieldRoot(h, parts).children(
              FieldLabel(h, parts).children(label),
              parts.control(
                h.input.class(inputVariants()).attrs({
                  name,
                  value,
                  type: secret ? "password" : "text",
                  autocomplete: secret ? "new-password" : "off",
                }),
              ),
            ),
        });
      const copy = (key: string, label: string, value: string) =>
        CopyValue(h, { key, props: { label, value: Redacted.make(value) } });
      const badge = (label: string, primary: boolean) =>
        h.span
          .class(
            "inline-flex h-5 w-fit shrink-0 items-center rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap",
            primary
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground",
          )
          .children(label);
      const section = (
        key: typeof SsoSection.Type,
        title: string,
        icon: typeof KeyRound,
        description: View.Content<typeof Message.Type> | null | undefined,
        content: View.Content<typeof Message.Type> | null | undefined,
        collapsible = true,
      ) => {
        const header = [
          h.span
            .class(card.icon)
            .attr("aria-hidden", "true")
            .children(icon(h, { size: 20 })),
          h.span
            .class(card.text)
            .children(h.span.class(card.title).children(title), description),
        ];
        if (!collapsible)
          return h.div.class(card.root, card.header).children(header);
        return Collapsible(h, {
          key,
          props: { open: ssoSectionOpen(model, key), keepMounted: true },
          onEmit: (event) =>
            event._tag === "Toggled"
              ? Message.SectionToggled({ section: key, open: event.open })
              : undefined,
          view: (parts) =>
            parts
              .root(h.div.class(card.root).attr("data-slot", "collapsible"))
              .children(
                parts
                  .trigger(
                    h.button
                      .class("group", card.header, card.trigger)
                      .attr("data-slot", "collapsible-trigger"),
                  )
                  .children(
                    header,
                    h.span
                      .class(card.chevron)
                      .attr("aria-hidden", "true")
                      .children(ChevronDown(h, { size: 16 })),
                  ),
                parts
                  .panel(
                    h.div
                      .class(card.panel)
                      .attr("data-slot", "collapsible-content"),
                  )
                  ?.children(content),
              ),
        });
      };
      return h.section.class("flex min-w-0 flex-col gap-4").children(
        h.div
          .class("space-y-1")
          .children(
            h.div
              .class("flex flex-wrap items-center justify-between gap-2")
              .children(
                h.h2
                  .class("text-sm leading-none font-medium")
                  .children(m.sso_settings_title()),
                connection &&
                  badge(
                    enabled ? m.sso_status_enabled() : m.sso_status_disabled(),
                    enabled,
                  ).attr("role", "status"),
              ),
            h.p
              .class("text-muted-foreground text-sm")
              .children(m.sso_settings_description()),
          ),
        h.div.class("flex flex-col gap-3").children(
          section(
            "connection",
            m.sso_connection_details(),
            KeyRound,
            connection &&
              h.span
                .class(card.description, "break-all")
                .children(connection.domain),
            h.form
              .key(
                `connection:${connection?.providerId ?? "new"}:${model.version}`,
              )
              .class("flex flex-col gap-4")
              .attr("novalidate", "")
              .on("submit", ({ fields }) => ssoSubmission(fields, connection))
              .children(
                field(
                  "issuer",
                  m.sso_issuer(),
                  connection?.issuer ?? "",
                  Boolean(connection),
                ),
                field(
                  "domain",
                  m.sso_domain(),
                  connection?.domain ?? "",
                  Boolean(connection),
                ),
                field(
                  "clientId",
                  m.sso_client_id(),
                  connection?.clientId ?? "",
                ),
                field("clientSecret", m.sso_client_secret(), "", false, true),
                h.p
                  .class("text-muted-foreground text-sm")
                  .children(
                    connection ? m.sso_update_help() : m.sso_save_help(),
                  ),
                Button(h, {
                  class: "self-start",
                  props: { type: "submit", disabled: busy },
                  loading: model.pending === "Save",
                }).children(m.sso_save()),
              ),
          ),
          connection?.callbackURL &&
            section(
              "callback",
              m.sso_callback_step(),
              Link,
              h.span.class(card.description).children(m.sso_callback_help()),
              copy("callback", m.sso_callback(), connection.callbackURL),
            ),
          connection &&
            section(
              "verification",
              m.sso_domain_verification(),
              ShieldCheck,
              badge(
                connection.domainVerified
                  ? m.sso_verified()
                  : m.sso_unverified(),
                connection.domainVerified,
              ).class("mt-1"),
              !connection.domainVerified && connection.verificationToken
                ? h.div
                    .class("grid gap-2")
                    .children(
                      h.p
                        .class("text-muted-foreground text-sm")
                        .children(m.sso_dns_help()),
                      copy(
                        "dns-name",
                        m.sso_dns_name(),
                        connection.verificationName,
                      ),
                      copy(
                        "dns-value",
                        m.sso_dns_value(),
                        connection.verificationToken,
                      ),
                      h.div
                        .class("mt-1")
                        .children(
                          action(
                            m.sso_verify(),
                            request(SsoOperation.Verify()),
                            "default",
                          ),
                        ),
                    )
                : undefined,
              !connection.domainVerified,
            ),
        ),
        connection &&
          h.div
            .class("flex flex-wrap gap-2")
            .children(
              action(
                enabled ? m.sso_disable() : m.sso_enable(),
                request(SsoOperation.Enable({ enabled: !enabled })),
                enabled ? "outline" : "default",
                busy || !connection.domainVerified,
              ),
              action(
                m.sso_remove(),
                Message.ConfirmRemoval({ open: true }),
                "destructive",
              ),
            ),
        error,
      );
    },
  })
  .pipe(Component.provide(ssoLayers));

export const OrganizationSecuritySettings = Html.component({
  name: "ScopedOrganizationSecuritySettings",
  props: OrganizationSecuritySettingsPropsSchema,
  model: Schema.Null,
  message: Schema.Never,
  reads: {
    auth: { owner: AuthProviderState, optional: true },
    locale: krakstackLocaleRead,
  },
  queries: {
    active: {
      query: GetActiveAuthOrganization,
      args: ({ props, reads }) => {
        const { auth } = reads;
        if (props.organizationId) return;
        const { baseUrl, organizationId } = organizationScope(props, {
          baseUrl: auth?.baseUrl,
          session: authSession(auth),
        });
        if (organizationId) return { baseUrl, organizationId };
      },
      dropPrevious: true,
      restore: false,
    },
  },
  restore: false,
})
  .make({
    init: () => null,
    update: () => null,
    view: (h) => {
      const auth = h.reads.auth;
      const session = authSession(auth);
      const active = AsyncResult.getOrElse(h.queries.active, () => null);
      const scope = ssoScope(h.props, auth?.baseUrl, session, active);
      if (!scope) return View.text("");
      return Settings(h, {
        key: JSON.stringify([
          scope.baseUrl,
          scope.organizationId,
          session?.user.id,
        ]),
        props: {
          ...h.props,
          ...scope,
          locale: h.props.locale ?? h.reads.locale?.locale ?? auth?.locale,
        },
      });
    },
  })
  .pipe(Component.provide(GetActiveAuthOrganization.live));
