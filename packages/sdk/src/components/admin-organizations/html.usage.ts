import { AdminOrganizationsTable } from "@krak-stack/auth/admin-organizations/html";
import {
  KrakstackAuthProvider,
  provideAuth,
} from "@krak-stack/auth/auth-provider/html";
import { Schema } from "effect";
import { Html } from "effect/ui/html";

export const Example = Html.component({
  name: "AdminOrganizationsPage",
  model: Schema.Null,
  message: Schema.Never,
})
  .make({
    init: () => null,
    update: () => null,
    view: (h) =>
      KrakstackAuthProvider(h, {
        props: { loadConfig: false },
        view: () => AdminOrganizationsTable(h, { props: {} }),
      }),
  })
  .pipe(provideAuth);
