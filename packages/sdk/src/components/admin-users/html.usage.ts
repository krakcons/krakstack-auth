import { AdminUsersTable } from "@krak-stack/auth/admin-users/html";
import { Schema } from "effect";
import { Html } from "effect/ui/html";

export const Example = Html.component({
  name: "AdminUsersPage",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  view: (h) => AdminUsersTable(h, { props: {} }),
});
