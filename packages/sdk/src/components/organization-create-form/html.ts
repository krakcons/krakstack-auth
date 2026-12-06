import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { AuthProviderState } from "../auth-provider/index.js";
import { OrganizationFormLive } from "../organization-profile-form/html.js";
import { OrganizationFormEvent } from "../organization-profile-form/index.js";
import { OrganizationCreateFormPropsSchema } from "./schema.js";

export type { OrganizationCreateFormProps } from "./schema.js";

export const OrganizationCreateForm = Html.component({
  name: "OrganizationCreateForm",
  props: OrganizationCreateFormPropsSchema,
  model: Schema.Null,
  events: OrganizationFormEvent,
  message: OrganizationFormEvent,
  reads: { auth: { owner: AuthProviderState, optional: true } },
  restore: false,
}).make({
  init: () => null,
  update: {
    Closed: ($, event) => $.set($.model).emit(event),
    PendingChanged: ($, event) => $.set($.model).emit(event),
    Saved: ($, event) => $.set($.model).emit(event),
  },
  view: (h) =>
    OrganizationFormLive(h, {
      key: h.props.baseUrl ?? h.reads.auth?.baseUrl ?? "",
      props: {
        ...h.props,
        baseUrl: h.props.baseUrl ?? h.reads.auth?.baseUrl,
        locale: h.props.locale ?? h.reads.auth?.locale,
      },
      onEmit: (event) => event,
    }),
});
