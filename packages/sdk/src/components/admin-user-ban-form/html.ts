import { Button } from "@/components/effectcn/button";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import {
  adminUserBanFormBehaviours,
  adminUserBanFormLabels,
  adminUserBanFormOptions,
  AdminUserBanFormMessage as Message,
  SaveAdminUserBan,
} from "./index.js";

export type { AdminUserBanFormProps } from "./schema.js";
export { AdminUserBanFormEvents } from "./index.js";

export const AdminUserBanForm = Html.component({
  ...adminUserBanFormOptions,
  reads: { locale: krakstackLocaleRead },
})
  .make({
    ...adminUserBanFormBehaviours,
    view: (h, { pending, error }) => {
      const { action, locale } = h.props;
      const labels = adminUserBanFormLabels(locale ?? h.reads.locale?.locale);
      const m = labels[action];
      return h.form
        .class("grid gap-4")
        .attr("aria-busy", pending ? "true" : "false")
        .on("submit", () => Message.Submitted())
        .children(
          error !== null &&
            h.p
              .attr("role", "alert")
              .class("text-sm text-destructive")
              .children(error || m.error),
          h.div.class("flex justify-end gap-2").children(
            Button(h, {
              variant: "outline",
              onPress: Message.Dismissed(),
              props: { type: "button", disabled: pending },
            }).children(labels.cancel),
            Button(h, {
              props: { type: "submit" },
              variant: "destructive",
              loading: pending,
            }).children(m.submit),
          ),
        );
    },
  })
  .pipe(Component.provide(SaveAdminUserBan.live));
