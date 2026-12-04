import { Button } from "@/components/effectcn/button";
import { Effect, Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Query, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { ExtraAccountDeletionPlan } from "../../extra/schema.js";
import { requestAccountDeletion } from "../account-deletion-request.js";
import { authHttpClient } from "../auth-client-api.js";
import { userButtonMessageFns, userButtonMessages } from "./messages.js";
import { userPanel, userTextField } from "./panel.html.js";
import { UserButtonPropsSchema } from "./schema.js";

const Unavailable = Schema.Literal("Unavailable");
const Password = Schema.Redacted(Schema.String);
const Props = Schema.Struct({
  baseUrl: UserButtonPropsSchema.fields.baseUrl,
  userId: Schema.String,
  locale: UserButtonPropsSchema.fields.locale,
  messages: UserButtonPropsSchema.fields.messages,
}).annotate({ identifier: "UserDeletionPanelProps" });

export class GetUserButtonDeletionPlan extends Query.Service<GetUserButtonDeletionPlan>()(
  "auth/GetUserButtonDeletionPlan",
  {
    args: { baseUrl: Props.fields.baseUrl, userId: Props.fields.userId },
    success: ExtraAccountDeletionPlan,
    error: Unavailable,
    persist: false,
    staleTime: "0 seconds",
  },
) {
  static live = this.toLayer(({ baseUrl }) =>
    authHttpClient(baseUrl).pipe(
      Effect.flatMap((client) => client.authExtra.getAccountDeletionPlan()),
      Effect.mapError(() => "Unavailable" as const),
    ),
  );
}

export class DeleteUserButtonAccount extends Command.Service<DeleteUserButtonAccount>()(
  "auth/DeleteUserButtonAccount",
  {
    args: { baseUrl: Props.fields.baseUrl, password: Password },
    success: Schema.Void,
    error: Unavailable,
  },
) {
  static live = this.toLayer(({ baseUrl, password }) =>
    requestAccountDeletion(Redacted.value(password), baseUrl).pipe(
      Effect.flatMap((result) =>
        result.success ? Effect.void : Effect.fail("Unavailable" as const),
      ),
      Effect.mapError(() => "Unavailable" as const),
    ),
  );
}

const Model = Schema.Struct({
  confirmation: Schema.String,
  status: Schema.Literals(["idle", "pending", "failed", "complete"]),
}).annotate({ identifier: "UserDeletionPanelModel" });
const Message = UiSchema.TaggedEnum({
  Close: {},
  Confirm: { value: Schema.String },
  Submit: {
    password: Password,
    confirmation: Schema.String,
    eligible: Schema.Boolean,
  },
  Failed: {},
  Completed: {},
});
const Events = UiSchema.TaggedEnum({ Closed: {}, Deleted: {} });
const isConfirmed = Schema.is(Schema.Literal("DELETE"));

export const UserDeletionPanel = Html.component({
  name: "UserDeletionPanel",
  props: Props,
  model: Model,
  message: Message,
  events: Events,
  queries: {
    plan: {
      query: GetUserButtonDeletionPlan,
      args: ({ props }) => ({ baseUrl: props.baseUrl, userId: props.userId }),
      restore: false,
      dropPrevious: true,
    },
  },
  restore: false,
}).make({
  init: () => ({ confirmation: "", status: "idle" }),
  update: ($, message) => {
    const { status } = $.model;
    switch (message._tag) {
      case "Close":
        return status === "pending"
          ? $.model
          : $.emit(status === "complete" ? Events.Deleted() : Events.Closed());
      case "Confirm":
        return { ...$.model, confirmation: message.value };
      case "Submit":
        if (
          status === "pending" ||
          status === "complete" ||
          !message.eligible ||
          !isConfirmed(message.confirmation)
        )
          return $.model;
        return $.set({ ...$.model, status: "pending" }).run(
          DeleteUserButtonAccount.make({
            baseUrl: $.props.baseUrl,
            password: message.password,
          }).pipe(
            Command.match({
              onSuccess: () => Message.Completed(),
              onFailure: () => Message.Failed(),
            }),
          ),
        );
      case "Failed":
        return { ...$.model, status: "failed" };
      case "Completed":
        return { confirmation: "", status: "complete" };
    }
  },
  view: (h, model) => {
    const m = userButtonMessageFns(
      userButtonMessages(h.props.messages, h.props.locale),
    );
    const plan = AsyncResult.getOrElse(h.queries.plan, () => null);
    const blocked = Boolean(plan?.organizations.length);
    const eligible = Boolean(
      plan && !blocked && !plan.adminAccount && !h.queries.plan.waiting,
    );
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
                eligible,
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
                userTextField(
                  h,
                  m.user_delete_password(),
                  {
                    name: "password",
                    type: "password",
                    autocomplete: "current-password",
                  },
                  { disabled: busy },
                ),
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
