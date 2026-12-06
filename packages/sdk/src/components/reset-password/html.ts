import { Button } from "@/components/effectcn/button";
import { FieldError, FieldLabel, FieldRoot } from "@/components/effectcn/field";
import { inputVariants } from "@/components/effectcn/input";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { Field } from "effect/ui/kit";
import { LoaderCircle } from "@krak-stack/registry/lucide-effect";
import { BackButton } from "../back-button/html.js";
import { PasswordInput } from "../password-input/html.js";
import { passwordResetClasses } from "./classes.js";
import {
  getPasswordResetForm,
  PasswordResetPageMessage,
  RunPasswordReset,
  passwordResetBehaviours,
  passwordResetOptions,
  passwordResetSubmission,
  resolvePasswordResetLocale,
} from "./index.js";

export type { PasswordResetPageProps } from "./schema.js";
export { RunPasswordReset, PasswordResetPageMessage };

export const ResetPassword = Html.component({
  ...passwordResetOptions,
  reads: { localeConfig: krakstackLocaleRead },
}).make({
  ...passwordResetBehaviours,
  view: (h, model) => {
    const { props } = h;
    const locale =
      props.locale ?? resolvePasswordResetLocale(h.reads.localeConfig?.locale);
    const form = getPasswordResetForm(model, props, locale);
    const classes = { ...passwordResetClasses, ...props.classes };
    const reset = model.step === "reset";
    const status =
      form.status &&
      h.p.class(classes.hint).attr("role", "status").children(form.status);
    return h.section
      .class(
        `${classes.root} bg-card text-card-foreground grid gap-4 rounded-xl border p-6`,
      )
      .attr("aria-labelledby", h.id("title"))
      .children(
        h.header.class("grid gap-1.5").children(
          BackButton(h, {
            href: props.signInHref ?? "/sign-in",
            label: form.back,
          }),
          h.h2
            .attr("id", h.id("title"))
            .class(`${classes.title} font-semibold`)
            .children(form.title),
          h.p
            .class(classes.hint)
            .children(
              form.description,
              form.emailDescription &&
                h.strong
                  .class(classes.address)
                  .children(form.emailDescription.email),
              form.emailDescription?.after,
            ),
        ),
        h.div.children(
          model.step === "complete"
            ? status
            : h.form
                .class(classes.form)
                .attrs({
                  novalidate: "",
                  "aria-busy": model.pending ? "true" : "false",
                })
                .on("submit", ({ fields }) =>
                  passwordResetSubmission(fields, locale),
                )
                .children(
                  reset
                     ? PasswordInput(h, {
                        key: "password",
                        props: {
                          name: "password",
                          label: form.password,
                          autoComplete: "new-password",
                          required: true,
                          error: form.passwordError,
                        },
                      })
                    : model.step === "request" &&
                        Field(h, {
                          key: "email",
                          props: { invalid: Boolean(form.emailError) },
                          view: (field) =>
                            FieldRoot(h, field).children(
                              FieldLabel(h, field).children(form.email),
                              field.control(
                                h.input.class(inputVariants()).attrs({
                                  type: "email",
                                  name: "email",
                                  autocomplete: "email",
                                  value: props.initialEmail,
                                  required: "",
                                }),
                              ),
                              form.emailError &&
                                FieldError(h, field)?.children(form.emailError),
                            ),
                        }),
                  status,
                  form.error &&
                    h.p
                      .attr("role", "alert")
                      .class(classes.error)
                      .children(form.error),
                  Button(h, {
                    props: { type: "submit", disabled: form.disabled },
                    class: reset ? "w-full" : classes.action,
                  }).children(
                    model.pending &&
                      LoaderCircle(h, { size: 16, className: classes.spinner }),
                    form.button,
                  ),
                ),
        ),
      );
  },
});

export const ResetPasswordLive = ResetPassword.pipe(
  Component.provide(RunPasswordReset.live),
);
