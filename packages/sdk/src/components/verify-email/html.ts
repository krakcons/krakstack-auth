import { Button } from "@/components/effectcn/button";
import { FieldError, FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Redacted } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { Field } from "effect/ui/kit";
import { AuthCodeInput } from "../auth-code-input/html.js";
import { BackButton } from "../back-button/html.js";
import { verifyEmailClasses as classes } from "./classes.js";
import {
  RunEmailVerification,
  VerifyEmailMessage,
  verifyEmailBehaviours,
  verifyEmailMessages,
  verifyEmailOptions,
} from "./index.js";

export type VerifyEmailProps = typeof verifyEmailOptions.props.Type;

export const VerifyEmail = Html.component({
  ...verifyEmailOptions,
  reads: { localeConfig: krakstackLocaleRead },
}).make({
  ...verifyEmailBehaviours,
  view: (h, model) => {
    const props = h.props;
    const locale =
      props.locale ??
      (h.reads.localeConfig?.locale.startsWith("fr") ? "fr" : "en");
    const copy = verifyEmailMessages[locale];
    const invalidEmail = model.issue === "invalidEmail";
    const invalidCode = model.issue === "invalidCode";
    return h.section
      .class(
        `${classes.root} bg-card text-card-foreground grid gap-4 rounded-xl border p-6`,
      )
      .attr("aria-labelledby", h.id("title"))
      .children(
        h.header
          .class("grid gap-1.5")
          .children(
            BackButton(h, {
              href: props.signInHref ?? "/sign-in",
              label: copy.back,
            }),
            h.h2
              .attr("id", h.id("title"))
              .class(`${classes.title} font-semibold`)
              .children(copy.title),
            h.p
              .class("text-muted-foreground text-sm")
              .children(copy.description),
          ),
        h.form
          .class(classes.form)
          .attr("novalidate", "")
          .attr("aria-busy", model.pending ? "true" : "false")
          .on("submit", ({ fields }) =>
            VerifyEmailMessage.Submitted({
              action: fields.action === "resend" ? "resend" : "verify",
              locale,
              fields: Redacted.make({
                email: fields.email ?? "",
                otp: fields.otp ?? "",
              }),
            }),
          )
          .children(
            Field(h, {
              key: "email",
              props: { invalid: invalidEmail },
              view: (field) =>
                FieldRoot(h, field).children(
                  FieldLabel(h, field).children(copy.email),
                  field.control(
                    h.input.class(inputVariants()).attrs({
                      type: "email",
                      name: "email",
                      autocomplete: "email",
                      value: props.initialEmail,
                      required: "",
                    }),
                  ),
                  invalidEmail &&
                    FieldError(h, field)?.children(copy.invalidEmail),
                ),
            }),
            AuthCodeInput(h, {
              key: "otp",
              props: {
                name: "otp",
                label: copy.code,
                error: invalidCode ? copy.invalidCode : undefined,
              },
            }),
            model.issue &&
              !invalidEmail &&
              !invalidCode &&
              h.p
                .attr("role", "alert")
                .class("text-destructive text-sm")
                .children(copy[model.issue]),
            model.resent &&
              h.p
                .attr("role", "status")
                .class(classes.status)
                .children(copy.resent),
            h.div.class(classes.actions).children(
              Button(h, {
                props: { type: "submit", disabled: model.pending },
              }).children(copy.submit),
              Button(h, {
                props: { type: "submit", disabled: model.pending },
                variant: "ghost",
              })
                .attrs({ name: "action", value: "resend" })
                .children(copy.resend),
            ),
          ),
      );
  },
});

/** Live transport. The host still owns session refresh and navigation after Verified. */
export const VerifyEmailLive = VerifyEmail.pipe(
  Component.provide(RunEmailVerification.live),
);
export { RunEmailVerification, VerifyEmailMessage };
