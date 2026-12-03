import { CopyValue } from "@krak-stack/registry/copy-value/html";
import { Button } from "@krak-stack/registry/effectcn/form";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Redacted } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { AsyncResult } from "effect/reactivity";
import { Mail, ShieldAlert } from "@krak-stack/registry/lucide-effect";
import { GetOrganizationAccessAccount } from "./query.js";
import { organizationAccessClasses as classes } from "./classes.js";
import {
  organizationAccessCopy,
  organizationAccessRequiredBehaviours,
  organizationAccessRequiredOptions,
  organizationAccountSwitchTarget,
  OrganizationAccessMessage,
  organizationAccessViewProps,
} from "./index.js";

export type OrganizationAccessRequiredProps =
  typeof organizationAccessViewProps.Type;

const AccessRequired = Html.component({
  ...organizationAccessRequiredOptions,
  reads: { localeConfig: krakstackLocaleRead },
  slots: ["content", "actions"],
  queries: {
    account: {
      query: GetOrganizationAccessAccount,
      args: ({ props }) =>
        props.loadSession ? { baseUrl: props.baseUrl } : undefined,
      onChange: (_result) => OrganizationAccessMessage.SessionChanged(),
    },
  },
}).make({
  ...organizationAccessRequiredBehaviours,
  view: (h) => {
    const props = {
      ...h.props,
      accountEmail: h.props.loadSession
        ? (AsyncResult.getOrElse(h.queries.account, () => null) ?? undefined)
        : h.props.accountEmail,
    };
    const locale = props.locale ?? h.reads.localeConfig?.locale;
    const copy = organizationAccessCopy(props, locale);
    const [accountBefore, accountAfter] =
      copy.member_required_signed_in_as.split("{email}", 2);
    return h.section
      .class(
        `${classes.root} bg-card text-card-foreground grid gap-4 rounded-xl border p-6`,
      )
      .attr("aria-labelledby", h.id("title"))
      .children(
        h.header
          .class("grid gap-1.5")
          .children(
            h.div.class(classes.icon).children(ShieldAlert(h, { size: 16 })),
            h.h2
              .attr("id", h.id("title"))
              .class("font-semibold")
              .children(copy.member_required_title),
            h.p
              .class("text-muted-foreground text-sm")
              .children(copy.description),
          ),
        h.div.class(classes.content).children(
          h.slots.content,
          props.contactEmail &&
            CopyValue(h, {
              props: {
                showLabel: true,
                label: copy.member_required_support_email,
                value: Redacted.make(props.contactEmail),
                locale,
              },
              slots: { icon: Mail(h, { size: 16 }) },
            }),
          props.switchStatus === "failed" &&
            h.p
              .attr("role", "alert")
              .class(classes.error)
              .children(copy.member_required_switch_error),
        ),
        h.div.class(classes.footer).children(
          props.accountEmail &&
            h.p
              .class(classes.account)
              .children(
                accountBefore,
                accountAfter !== undefined &&
                  h.strong.class("font-semibold").children(props.accountEmail),
                accountAfter,
              ),
          props.accountEmail &&
            props.signInHref &&
            Button(h, {
              class: classes.switchAccount,
              props: {
                type: "button",
                disabled: !organizationAccountSwitchTarget(props),
              },
              onPress: OrganizationAccessMessage.SwitchPressed({
                hasAccount: true,
              }),
            }).children(copy.member_required_switch_account),
          h.slots.actions,
        ),
      );
  },
});

export const OrganizationAccessRequired = AccessRequired.pipe(
  Component.provide(GetOrganizationAccessAccount.live),
);
