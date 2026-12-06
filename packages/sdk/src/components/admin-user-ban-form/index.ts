import { Effect, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { authHttpClient } from "../auth-client-api.js";
import {
  AdminUserBanAction,
  AdminUserBanFormPropsSchema,
  type AdminUserBanFormProps,
} from "./schema.js";

const defaultMessages = {
  en: {
    ban: {
      title: "Ban user",
      description:
        "Are you sure you want to ban {name} ({email})? They will not be able to sign in.",
      submit: "Ban",
      error: "Unable to ban user.",
    },
    unban: {
      title: "Unban user",
      description:
        "Are you sure you want to unban {name} ({email})? They will be able to sign in again.",
      submit: "Unban",
      error: "Unable to unban user.",
    },
    cancel: "Cancel",
  },
  fr: {
    ban: {
      title: "Bannir l'utilisateur",
      description:
        "Êtes-vous sûr de vouloir bannir {name} ({email}) ? Il ne pourra plus se connecter.",
      submit: "Bannir",
      error: "Impossible de bannir l'utilisateur.",
    },
    unban: {
      title: "Débannir l'utilisateur",
      description:
        "Êtes-vous sûr de vouloir débannir {name} ({email}) ? Il pourra se reconnecter.",
      submit: "Débannir",
      error: "Impossible de débannir l'utilisateur.",
    },
    cancel: "Annuler",
  },
} as const;

export const adminUserBanFormLabels = (locale = "en") =>
  defaultMessages[locale.toLowerCase().split("-")[0] === "fr" ? "fr" : "en"];

export const canRunAdminUserBanAction = (
  action: AdminUserBanAction,
  user: Pick<AdminUserBanFormProps["user"], "banned">,
) => (action === "unban" ? !!user.banned : !user.banned);

export const AdminUserBanFormMessage = UiSchema.TaggedEnum({
  Submitted: {},
  Dismissed: {},
  Succeeded: {},
  Failed: { error: Schema.String },
}).annotate({ identifier: "AdminUserBanFormMessage" });

export const AdminUserBanFormEvents = UiSchema.TaggedEnum({
  Saved: {},
  Closed: {},
}).annotate({ identifier: "AdminUserBanFormEvents" });

const Message = AdminUserBanFormMessage;
const Events = AdminUserBanFormEvents;

export class SaveAdminUserBan extends Command.Service<SaveAdminUserBan>()(
  "auth/SaveAdminUserBan",
  {
    args: {
      baseUrl: AdminUserBanFormPropsSchema.fields.baseUrl,
      action: AdminUserBanAction,
      userId: Schema.String,
    },
    success: Message,
  },
) {
  static live = this.toLayer(({ baseUrl, action, userId }) =>
    Effect.gen(function* () {
      const client = yield* authHttpClient(baseUrl);
      const payload = { userId };
      if (action === "ban") {
        yield* client.auth.adminBanUser({ payload });
      } else {
        yield* client.auth.adminUnbanUser({ payload });
      }
    }).pipe(
      Effect.match({
        onSuccess: () => Message.Succeeded(),
        onFailure: (cause) =>
          Message.Failed({
            error: cause instanceof Error ? cause.message : "",
          }),
      }),
    ),
  );
}

export const adminUserBanFormOptions = {
  name: "AdminUserBanForm",
  props: AdminUserBanFormPropsSchema,
  model: Schema.Struct({
    pending: Schema.Boolean,
    error: Schema.NullOr(Schema.String),
  }).annotate({ identifier: "AdminUserBanFormModel" }),
  message: Message,
  events: Events,
  restore: false,
} as const;

type Model = typeof adminUserBanFormOptions.model.Type;
type Msg = typeof Message.Type;
type Event = typeof Events.Type;

const update: (
  $: Component.Update<Model, Msg, Event, AdminUserBanFormProps>,
  message: Msg,
) => Model | Component.Step<Model, Msg, Event, SaveAdminUserBan> =
  Component.define(adminUserBanFormOptions).update({
    Submitted: ($) => {
      const { baseUrl, action, user } = $.props;
      return $.model.pending || !canRunAdminUserBanAction(action, user)
        ? $.model
        : $.evolve({ pending: true, error: null }).run(
            SaveAdminUserBan.make({ baseUrl, action, userId: user.id }),
          );
    },
    Dismissed: ($) =>
      $.model.pending ? $.model : $.set($.model).emit(Events.Closed()),
    Succeeded: ($) =>
      $.model.pending
        ? $.evolve({ pending: false }).emit(Events.Saved())
        : $.model,
    Failed: ($, { error }) =>
      $.model.pending ? $.evolve({ pending: false, error }) : $.model,
  });

export const adminUserBanFormBehaviours = {
  init: (): Model => ({ pending: false, error: null }),
  update,
};
