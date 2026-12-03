import {
  AuthProviderMessage,
  AuthProviderState,
  KrakstackAuthProvider,
  provideAuth,
} from "@krak-stack/auth/auth-provider/html";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Account = Html.component({
  name: "Account",
  model: Schema.Null,
  message: Schema.Never,
  reads: { auth: AuthProviderState },
}).make({
  init: () => null,
  update: () => null,
  view: (h) => {
    const session = AsyncResult.map(h.reads.auth.session, Redacted.value);
    return AsyncResult.isSuccess(session) && session.value
      ? h.p(session.value.user.email)
      : h.text("");
  },
});

export const Example = Html.component({
  name: "Example",
  model: Schema.Null,
  message: Schema.Never,
})
  .make({
    init: () => null,
    update: () => null,
    view: (h) =>
      KrakstackAuthProvider(h, {
        props: { loadConfig: false },
        view: () => Account(h, {}),
      }),
  })
  .pipe(provideAuth);

// Read project configuration and organizations, and ask their owner to refresh.
const Message = UiSchema.TaggedEnum({ Refresh: {} }).annotate({
  identifier: "ProjectAccountMessage",
});
const ProjectAccount = Html.component({
  name: "ProjectAccount",
  model: Schema.Null,
  message: Message,
  reads: { auth: AuthProviderState },
}).make({
  init: () => null,
  update: ($) =>
    $.send(AuthProviderState, AuthProviderMessage.RefreshSession()),
  view: (h) => {
    const { config, locale, organizations, session } = h.reads.auth;
    const project = AsyncResult.getOrElse(config, () => null);
    const list = AsyncResult.getOrElse(organizations, () => []);

    return h.section.children(
      h.h2.children(project?.name),
      Account(h, {}),
      h.ul.children(
        list.map((organization) => h.li.children(organization.name)),
      ),
      h.button
        .attr("type", "button")
        .disabled(session.waiting || organizations.waiting)
        .on("click", Message.Refresh())
        .children(locale === "fr" ? "Actualiser le compte" : "Refresh account"),
    );
  },
});

export const ProjectExample = Html.component({
  name: "ProjectExample",
  model: Schema.Null,
  message: Schema.Never,
})
  .make({
    init: () => null,
    update: () => null,
    view: (h) =>
      KrakstackAuthProvider(h, {
        props: { projectId: "your-project-id", loadOrganizations: true },
        view: () => ProjectAccount(h, {}),
      }),
  })
  .pipe(provideAuth);
