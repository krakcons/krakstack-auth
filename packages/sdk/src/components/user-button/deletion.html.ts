import { Button } from "@/components/effectcn/button";
import { PasswordInput } from "../password-input/html.js";
import { Redacted } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Html } from "effect/ui/html";
import {
  accountDeletionBehaviours,
  accountDeletionOptions,
  canDeleteAccount,
  isConfirmed,
} from "../account-deletion/index.js";
import { AccountDeletionMessage as Message } from "../account-deletion/schema.js";
import { userButtonMessageFns, userButtonMessages } from "./messages.js";
import { userPanel, userTextField } from "./panel.html.js";
export {
  DeleteUserButtonAccount,
  GetUserButtonDeletionPlan,
} from "../account-deletion/index.js";

export const UserDeletionPanel = Html.component(accountDeletionOptions).make({
  ...accountDeletionBehaviours,
  view: (h, model) => {
    const m = userButtonMessageFns(
      userButtonMessages(h.props.messages, h.props.locale),
    );
    const plan = AsyncResult.getOrElse(h.queries.plan, () => null);
    const blocked = Boolean(plan?.organizations.length);
    const eligible = canDeleteAccount(h.queries.plan);
    const busy = model.status === "pending";
    const complete = model.status === "complete";
    const list = (
      title: string,
      names: readonly { id: string; name: string }[],
      warning?: string,
    ) =>
      h.section
        .class("grid gap-2")
        .children(
          h.h3
            .class("text-sm font-semibold")
            .children(`${title} (${names.length})`),
          h.ul
            .class("grid gap-2 sm:grid-cols-2")
            .children(
              names.map(({ id, name }) =>
                h.li
                  .key(id)
                  .class("rounded-lg border p-3 text-sm")
                  .children(name),
              ),
            ),
          warning &&
            h.p
              .attr("role", "status")
              .class("text-muted-foreground text-xs")
              .children(warning),
        );
    return userPanel(h, {
      title: m.user_delete_title(),
      description: complete
        ? m.user_delete_complete()
        : m.user_delete_description(),
      close: busy ? undefined : Message.Close(),
      closeLabel: m.user_account_cancel(),
      children: complete
        ? Button(h, {
            props: { type: "button" },
            onPress: Message.Close(),
          }).children(m.user_delete_done())
        : h.form
            .class("grid gap-4")
            .attr("aria-busy", busy ? "true" : "false")
            .on("submit", ({ fields }) =>
              Message.Submit({
                password: Redacted.make(fields.password ?? ""),
                confirmation: fields.confirmation ?? "",
              }),
            )
            .children(
              !plan &&
                h.p
                  .attr("role", "status")
                  .class("text-muted-foreground text-sm")
                  .children(m.user_delete_load_error()),
              plan &&
                plan.projects.length > 0 &&
                list(
                  m.user_delete_projects(),
                  plan.projects,
                  plan.projects.some(({ ready }) => !ready)
                    ? m.user_delete_missing()
                    : undefined,
                ),
              plan &&
                blocked &&
                list(m.user_delete_organizations(), plan.organizations),
              blocked &&
                h.p
                  .attr("role", "alert")
                  .class("text-destructive text-sm")
                  .children(m.user_delete_owner()),
              plan?.adminAccount &&
                h.p
                  .attr("role", "alert")
                  .class("text-destructive text-sm")
                  .children(m.user_delete_admin()),
              !blocked &&
                PasswordInput(h, {
                  props: {
                    name: "password",
                    label: m.user_delete_password(),
                    autoComplete: "current-password",
                    disabled: busy,
                  },
                }),
              !blocked &&
                userTextField(
                  h,
                  m.user_delete_confirm(),
                  {
                    name: "confirmation",
                    value: model.confirmation,
                    autocomplete: "off",
                  },
                  {
                    disabled: busy,
                    onInput: (value) => Message.Confirm({ value }),
                  },
                ),
              model.status === "failed" &&
                h.p
                  .attr("role", "alert")
                  .class("text-destructive text-sm")
                  .children(m.user_delete_error()),
              h.p
                .class("text-muted-foreground text-xs")
                .children(m.user_delete_retention()),
              h.div.class("flex justify-end gap-2").children(
                Button(h, {
                  props: { type: "button", disabled: busy },
                  variant: "outline",
                  onPress: Message.Close(),
                }).children(m.user_account_cancel()),
                !blocked &&
                  Button(h, {
                    props: {
                      type: "submit",
                      disabled:
                        !eligible || !isConfirmed(model.confirmation) || busy,
                    },
                    variant: "destructive",
                  }).children(m.user_delete_title()),
              ),
            ),
    });
  },
});
