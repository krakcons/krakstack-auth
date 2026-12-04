import {
  KrakstackAuthProvider,
  provideAuth,
} from "@krak-stack/auth/auth-provider/html";
import { MemberRequired } from "@krak-stack/auth/member-required/html";
import { Schema } from "effect";
import { Html } from "effect/ui/html";

export const OrganizationPage = Html.component({
  name: "OrganizationPage",
  props: Schema.Struct({ organizationId: Schema.String }),
  model: Schema.Null,
  message: Schema.Never,
})
  .make({
    init: () => null,
    update: () => null,
    view: (h) =>
      KrakstackAuthProvider(h, {
        props: {},
        view: () =>
          MemberRequired(h, {
            props: { organizationId: h.props.organizationId },
            slots: { content: h.p.children("Organization dashboard") },
          }),
      }),
  })
  .pipe(provideAuth);
