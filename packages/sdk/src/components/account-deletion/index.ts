import { Effect, Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, Query } from "effect/ui";
import { ExtraAccountDeletionPlan } from "../../extra/schema.js";
import { requestAccountDeletion } from "../account-deletion-request.js";
import { authHttpClient } from "../auth-client-api.js";
import {
  AccountDeletionEvent as Events,
  AccountDeletionMessage as Message,
  AccountDeletionModel as Model,
  AccountDeletionPassword,
  AccountDeletionProps as Props,
} from "./schema.js";

const Unavailable = Schema.Literal("Unavailable");
const scope = { baseUrl: Props.fields.baseUrl, userId: Props.fields.userId };

export class GetUserButtonDeletionPlan extends Query.Service<GetUserButtonDeletionPlan>()(
  "auth/GetUserButtonDeletionPlan",
  {
    args: scope,
    success: ExtraAccountDeletionPlan,
    error: Unavailable,
    persist: false,
    staleTime: 0,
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
    args: { baseUrl: Props.fields.baseUrl, password: AccountDeletionPassword },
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

class RefreshAccountDeletionPlan extends Command.Service<RefreshAccountDeletionPlan>()(
  "auth/RefreshAccountDeletionPlan",
  { args: scope, success: Component.Noop },
) {
  static live = this.toLayer((target) =>
    GetUserButtonDeletionPlan.invalidate(target),
  );
}

const target = ({ baseUrl, userId }: typeof Props.Type) => ({
  baseUrl,
  userId,
});
export const accountDeletionOptions = {
  name: "UserDeletionPanel",
  props: Props,
  model: Model,
  message: Message,
  events: Events,
  queries: {
    plan: {
      query: GetUserButtonDeletionPlan,
      args: ({ props }: { props: typeof Props.Type }) => target(props),
      restore: false,
      dropPrevious: true,
    },
  },
  restore: false,
} as const;

export const isConfirmed = Schema.is(Schema.Literal("DELETE"));
export const canDeleteAccount = (
  result: AsyncResult.AsyncResult<
    typeof ExtraAccountDeletionPlan.Type,
    unknown
  >,
) =>
  AsyncResult.isSuccess(result) &&
  !result.waiting &&
  !result.value.adminAccount &&
  result.value.organizations.length === 0;

type State = typeof Model.Type;
type Msg = typeof Message.Type;
type Event = typeof Events.Type;
const update: (
  context: Component.Update<
    State,
    Msg,
    Event,
    typeof Props.Type,
    {
      plan: Component.QueryOne<typeof GetUserButtonDeletionPlan>;
    }
  >,
  message: Msg,
) =>
  | State
  | Component.Step<
      State,
      Msg,
      Event,
      DeleteUserButtonAccount | RefreshAccountDeletionPlan
    > = Component.define(accountDeletionOptions).update({
  Close: ($) =>
    $.model.status === "pending"
      ? $.model
      : $.emit(
          $.model.status === "complete" ? Events.Deleted() : Events.Closed(),
        ),
  Confirm: ($, { value }) => $.evolve({ confirmation: value }),
  Refresh: ($) =>
    $.model.status === "complete"
      ? $.model
      : $.run(RefreshAccountDeletionPlan.make(target($.props))),
  Submit: ($, { confirmation, password }) => {
    if (
      $.model.status === "pending" ||
      $.model.status === "complete" ||
      !canDeleteAccount($.queries.plan) ||
      !isConfirmed(confirmation)
    )
      return $.model;
    return $.evolve({ status: "pending" }).run(
      DeleteUserButtonAccount.make({ baseUrl: $.props.baseUrl, password }).pipe(
        Command.match({
          onSuccess: () => Message.Completed(),
          onFailure: () => Message.Failed(),
        }),
      ),
    );
  },
  Failed: ($) => $.evolve({ status: "failed" }),
  Completed: (): State => ({ confirmation: "", status: "complete" }),
});

export const accountDeletionBehaviours = {
  init: (): State => ({ confirmation: "", status: "idle" }),
  update,
};

export const accountDeletionLayers = [
  GetUserButtonDeletionPlan.live,
  DeleteUserButtonAccount.live,
  RefreshAccountDeletionPlan.live,
] as const;
