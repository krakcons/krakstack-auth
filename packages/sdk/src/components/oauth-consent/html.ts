import { AppBrand } from "@krak-stack/registry/app-brand/html";
import { Button } from "@/components/effectcn/button";
import { FieldLabel, FieldRoot } from "@/components/effectcn/field";
import {
  Bot,
  BookOpen,
  Building2,
  CircleAlert,
  KeyRound,
  Mail,
  Pencil,
  UserRound,
} from "@krak-stack/registry/lucide-effect";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { Field, Select } from "effect/ui/kit";
import {
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPopup,
  SelectPositioner,
  SelectTrigger,
  SelectValue,
} from "@/components/effectcn/select";
import { consentClasses } from "./classes.js";
import {
  consentState,
  OAuthConsentMessage,
  oauthConsentBehaviours,
  oauthConsentLayers,
  oauthConsentOptions,
  resolveConsentMessages,
} from "./index.js";
export { readConsentAuthorization } from "./index.js";
export type { OAuthConsentProps } from "./schema.js";

const scopeIcons: Readonly<Record<string, typeof KeyRound>> = {
  "mcp:read": BookOpen,
  "mcp:write": Pencil,
  openid: UserRound,
  profile: UserRound,
  email: Mail,
};

export const OAuthConsent = Html.component({
  ...oauthConsentOptions,
  reads: { locale: krakstackLocaleRead },
}).make({
  ...oauthConsentBehaviours,
  view: (h, model) => {
    const locale =
      h.props.locale ??
      (h.reads.locale?.locale.toLowerCase().split("-")[0] === "fr"
        ? "fr"
        : "en");
    const copy = resolveConsentMessages(locale, h.props.messages);
    const classes = consentClasses(h.props.classes);
    const {
      request,
      decision,
      context,
      items,
      selectedOrganization,
      loading,
      pending,
    } = consentState(model, h.props, h.queries.context, locale);
    const email = context?.email;
    const description = copy.description({
      clientName: context?.clientName ?? request?.clientId ?? "",
      email,
    });
    const emailStart = email ? description.lastIndexOf(email) : -1;
    const permissions =
      request?.scopes.filter((scope) => scope !== "offline_access") ?? [];
    const notice = [
      request?.scopes.includes("offline_access") && copy.backgroundAccess,
      copy.notice,
    ]
      .filter(Boolean)
      .join(" ");
    const id = h.id("title");
    const organizationId = h.id("organization");
    const organizationDisabled = loading || items.length === 0 || pending;
    const organizationRow = (item: (typeof items)[number], key: string) =>
      AppBrand(h, {
        key,
        props: {
          label: item.label,
          subtitle: item.slug,
          imageSrc: item.image,
          classNames: { visual: "size-7", image: "object-contain" },
        },
        slots: {
          icon: Building2(h, { size: 16, color: "var(--primary-foreground)" }),
        },
      });
    return h.section
      .class(
        "bg-card text-card-foreground grid w-full max-w-md gap-4 rounded-2xl border p-6 shadow-sm",
      )
      .attr("aria-labelledby", id)
      .children(
        h.header.class("flex flex-col items-center gap-3 text-center").children(
          h.div
            .class(
              "bg-primary/10 text-primary flex size-12 items-center justify-center rounded-2xl",
            )
            .children(Bot(h, { size: 24 })),
          h.h2
            .attr("id", id)
            .class("text-xl font-semibold")
            .children(copy.title),
          h.p
            .class("text-muted-foreground w-full text-sm text-pretty")
            .attr("aria-busy", loading ? "true" : "false")
            .children(
              !request
                ? copy.invalidRequest
                : loading
                  ? h.span
                      .class(
                        "flex h-10 flex-col items-center justify-center gap-2",
                      )
                      .attr("aria-hidden", "true")
                      .children(
                        h.span.class(
                          "bg-muted h-3 w-3/4 animate-pulse rounded motion-reduce:animate-none",
                        ),
                        h.span.class(
                          "bg-muted h-3 w-1/2 animate-pulse rounded motion-reduce:animate-none",
                        ),
                      )
                  : email && emailStart >= 0
                    ? [
                        description.slice(0, emailStart),
                        h.strong.class("font-semibold").children(email),
                        description.slice(emailStart + email.length),
                      ]
                    : description,
            ),
        ),
        request?.organizationRequired &&
          Field(h, {
            props: {
              id: organizationId,
              described: true,
              filled: selectedOrganization !== undefined,
              disabled: organizationDisabled,
            },
            view: (field) =>
              FieldRoot(h, field, { class: "gap-2" })
                .attr("aria-busy", loading ? "true" : "false")
                .children(
                  FieldLabel(h, field)
                    .attr("id", h.id("organization-label"))
                    .children(copy.organizationLabel),
                  Select(h, {
                    props: {
                      id: organizationId,
                      open: model.organizationOpen && !organizationDisabled,
                      items,
                      value: selectedOrganization?.value ?? null,
                      placeholder: copy.organizationPlaceholder,
                      disabled: field.disabled,
                      alignItemWithTrigger: false,
                      sideOffset: 4,
                    },
                    onEmit: {
                      RequestedOpen: () =>
                        OAuthConsentMessage.OrganizationOpenChanged({
                          open: true,
                        }),
                      RequestedClose: () =>
                        OAuthConsentMessage.OrganizationOpenChanged({
                          open: false,
                        }),
                      Picked: ({ value }) =>
                        typeof value === "string"
                          ? OAuthConsentMessage.Selected({ id: value })
                          : undefined,
                      Settled: () => undefined,
                    },
                    view: (select) =>
                      h.div.children(
                        field
                          .control(
                            SelectTrigger(h, select, {
                              class: "h-12 w-full min-w-0",
                            }),
                          )
                          .attr("aria-labelledby", h.id("organization-label"))
                          .children(
                            SelectValue(h, select).children(
                              selectedOrganization &&
                                organizationRow(
                                  selectedOrganization,
                                  "trigger",
                                ),
                            ),
                            SelectIcon(h, select),
                          ),
                        SelectPositioner(h, select)
                          // Let the themed popup paint the surface, not the browser's popover.
                          .class("overflow-visible border-0 bg-transparent p-0")
                          .children(
                            SelectPopup(h, select, {
                              class:
                                "text-popover-foreground w-[var(--anchor-width)] min-w-0 shadow-md",
                            }).children(
                              items.map((item) =>
                                SelectItem(h, select, {
                                  value: item.value,
                                }).children(
                                  SelectItemText(h, select).children(
                                    organizationRow(
                                      item,
                                      `option-${item.value}`,
                                    ),
                                  ),
                                  SelectItemIndicator(h, select, {
                                    value: item.value,
                                    class: "border-primary",
                                  }),
                                ),
                              ),
                            ),
                          ),
                      ),
                  }),
                  field
                    .description(h.p.class("text-muted-foreground text-xs"))
                    .children(
                      loading || items.length > 0
                        ? copy.organizationNotice
                        : copy.organizationUnavailable,
                    ),
                ),
          }),
        request?.organizationRequired &&
          permissions.length > 0 &&
          h.hr.class("border-border"),
        permissions.length > 0 &&
          h.div.class(classes.permissions).children(
            h.p.class("text-sm font-medium").children(copy.requestedScopes),
            h.ul.class(classes.permissionList).children(
              permissions.map((scope) => {
                const permission = copy.permissions[scope];
                const Icon = Object.hasOwn(scopeIcons, scope)
                  ? scopeIcons[scope]
                  : KeyRound;
                const title = permission?.title ?? scope;
                const verbEnd =
                  scope === "mcp:read" || scope === "mcp:write"
                    ? title.search(/\s/)
                    : -1;
                return h.li
                  .key(scope)
                  .class(classes.permission)
                  .children(
                    Icon(h, { size: 16, className: "mt-0.5 shrink-0" }),
                    h.div
                      .class(classes.permissionContent)
                      .children(
                        h.p
                          .class("text-sm")
                          .children(
                            verbEnd > 0
                              ? [
                                  h.strong
                                    .class("font-semibold")
                                    .children(title.slice(0, verbEnd)),
                                  title.slice(verbEnd),
                                ]
                              : title,
                          ),
                        permission?.description &&
                          h.p
                            .class(classes.permissionDescription)
                            .children(permission.description),
                      ),
                  );
              }),
            ),
          ),
        h.footer.class("flex flex-col gap-2").children(
          notice && h.p.class(classes.notice).children(notice),
          decision?.phase === "failed" &&
            h.p
              .attr("role", "alert")
              .class("text-destructive mb-1 flex items-start gap-2 text-sm")
              .children(
                CircleAlert(h, { size: 16, className: "mt-0.5 shrink-0" }),
                copy.error,
              ),
          Button(h, {
            props: {
              type: "button",
              disabled:
                !request ||
                pending ||
                (request.organizationRequired &&
                  (loading || !selectedOrganization)),
            },
            onPress: OAuthConsentMessage.Submitted({ accept: true }),
          }).children(copy.allow),
          Button(h, {
            props: { type: "button", disabled: !request || pending },
            variant: "ghost",
            onPress: OAuthConsentMessage.Submitted({ accept: false }),
          }).children(copy.deny),
        ),
      );
  },
});

export const OAuthConsentLive = OAuthConsent.pipe(
  Component.provide(oauthConsentLayers),
);
