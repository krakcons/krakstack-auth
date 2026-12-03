import {
  AuthProviderState,
  KrakstackAuthProvider,
  provideAuth,
} from "@krak-stack/auth/auth-provider/html";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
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
