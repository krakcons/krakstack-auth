import { Button } from "@/components/effectcn/button";
import { FieldError, FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Redacted } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { Checkbox, Field } from "effect/ui/kit";
import { Check, LoaderCircle } from "@krak-stack/registry/lucide-effect";
import { AuthCodeInput } from "../auth-code-input/html.js";
import { BackButton } from "../back-button/html.js";
import { backToSignIn } from "../back-button/index.js";
import {
  resolveTwoFactorLocale,
  resolveTwoFactorMessages,
  RunTwoFactor,
  TwoFactorMessage,
  twoFactorBehaviours,
  twoFactorCodeLabel,
  TwoFactorEvent,
  twoFactorOptions,
} from "./index.js";
import { twoFactorClasses as classes } from "./classes.js";

export type { TwoFactorPageProps } from "./schema.js";
export { RunTwoFactor, TwoFactorEvent, TwoFactorMessage };

export const TwoFactor = Html.component({
  ...twoFactorOptions,
  reads: { localeConfig: krakstackLocaleRead },
}).make({
  ...twoFactorBehaviours,
  view: (h, model) => {
    const locale =
      h.props.locale ?? resolveTwoFactorLocale(h.reads.localeConfig?.locale);
    const copy = resolveTwoFactorMessages(h.props, locale);
    const backup = model.mode === "backup";
    const codeLabel = twoFactorCodeLabel(model.mode, copy);
    const codeError =
      model.issue === "invalid" || model.issue === "badCode"
        ? copy[model.issue]
        : undefined;
    return h.section
      .class(
        `${classes.root} bg-card text-card-foreground grid gap-4 rounded-xl border p-6`,
      )
      .attr("aria-labelledby", h.id("title"))
      .children(
        h.header.class("grid gap-1.5").children(
          BackButton(h, {
            href: h.props.signInHref ?? "/sign-in",
            label: backToSignIn[locale],
          }),
          h.h2
            .attr("id", h.id("title"))
            .class(`${classes.title} font-semibold`)
            .children(copy.title),
          h.p.class("text-muted-foreground text-sm").children(copy[model.mode]),
        ),
        h.form
          .class(classes.form)
          .attrs({
            novalidate: "",
            "aria-busy": model.pending ? "true" : "false",
          })
          .on("submit", ({ fields }) =>
            TwoFactorMessage.Submitted({
              locale,
              fields: Redacted.make({
                code: fields.code ?? "",
                trustDevice: fields.trustDevice !== undefined,
              }),
            }),
          )
          .children(
            backup
              ? Field(h, {
                  key: model.mode,
                  props: { invalid: Boolean(codeError) },
                  view: (field) =>
                    FieldRoot(h, field).children(
                      FieldLabel(h, field).children(codeLabel),
                      field.control(
                        h.input.class(inputVariants()).attrs({
                          name: "code",
                          autocomplete: "one-time-code",
                          inputmode: "text",
                          required: "",
                        }),
                      ),
                      codeError && FieldError(h, field)?.children(codeError),
                    ),
                })
              : AuthCodeInput(h, {
                  key: model.mode,
                  props: {
                    name: "code",
                    label: codeLabel,
                    error: codeError,
                  },
                }),
            Checkbox(h, {
              props: { name: "trustDevice", checked: model.trustDevice },
              onEmit: {
                Toggled: ({ checked }) =>
                  TwoFactorMessage.TrustChanged({ checked }),
              },
              view: (checkbox) =>
                h.label
                  .class("flex items-center gap-2 text-sm")
                  .children(
                    checkbox
                      .root(
                        h.button.class(
                          "inline-flex size-4 items-center justify-center rounded-sm border border-input focus-visible:ring-2 focus-visible:ring-ring data-checked:bg-primary data-checked:text-primary-foreground",
                        ),
                      )
                      .children(
                        checkbox.checked &&
                          checkbox
                            .indicator(h.span)
                            .children(Check(h, { size: 16 })),
                      ),
                    copy.trust,
                  ),
            }),
            model.issue &&
              !codeError &&
              h.p
                .attr("role", "alert")
                .class(classes.error)
                .children(copy[model.issue]),
            model.mode === "email" &&
              model.emailSent &&
              h.p
                .attr("role", "status")
                .class(classes.status)
                .children(copy.sent),
            h.div.class(classes.actions).children(
              Button(h, {
                props: { type: "submit", disabled: model.pending },
              }).children(
                model.pending &&
                  LoaderCircle(h, { size: 16, className: "animate-spin" }),
                copy.submit,
              ),
              Button(h, {
                variant: "ghost",
                props: { type: "button", disabled: model.pending },
                onPress: TwoFactorMessage.SendEmail({ locale }),
              }).children(copy.sendEmail),
              Button(h, {
                variant: "ghost",
                props: { type: "button", disabled: model.pending },
                onPress: TwoFactorMessage.ModeChanged({
                  mode: backup ? "totp" : "backup",
                }),
              }).children(backup ? copy.useTotp : copy.useBackup),
            ),
          ),
      );
  },
});

export const TwoFactorLive = TwoFactor.pipe(
  Component.provide(RunTwoFactor.live),
);
