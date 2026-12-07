import { Button } from "@/components/effectcn/button";
import {
  SelectIcon,
  SelectItem,
  SelectItemCheckbox,
  SelectItemText,
  SelectLabel,
  SelectPopup,
  SelectPositioner,
  SelectTrigger,
  SelectValue,
} from "@/components/effectcn/select";
import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { Select } from "effect/ui/kit";
import { krakstackLocaleRead } from "@krak-stack/registry/krakstack-provider/html";
import { memberRolesFormClasses as classes } from "./classes.js";
import {
  canSubmitMemberRoles,
  memberRolesFormBehaviours,
  memberRolesFormMessages,
  memberRolesFormOptions,
  MemberRolesFormMessage as Message,
  selectedMemberRoles,
} from "./index.js";
import { MemberRolesFormEvent, MemberRolesFormPropsSchema, MemberRoleSelection } from "./schema.js";

export { MemberRolesFormEvent, MemberRolesFormPropsSchema };
export type { MemberRolesFormMessages, MemberRolesFormProps } from "./schema.js";

export const MemberRolesForm = Html.component({
  ...memberRolesFormOptions,
  reads: { locale: krakstackLocaleRead },
}).make({
  ...memberRolesFormBehaviours,
  view: (h, model) => {
    const { roles, pending, invalid, error } = h.props;
    const m = memberRolesFormMessages(h.props.locale ?? h.reads.locale?.locale, h.props.messages);
    const errorId = h.id("roles-error");
    return h.form
      .class(classes.form)
      .attrs({ novalidate: "", "aria-busy": pending ? "true" : "false" })
      .on("submit", () => Message.Submitted())
      .children(
        Select(h, {
          props: {
            multiple: true,
            disabled: pending,
            open: model.open && !pending,
            value: selectedMemberRoles(h.props, model),
            items: roles,
            alignItemWithTrigger: false,
            sideOffset: 4,
          },
          onEmit: {
            RequestedOpen: () => Message.OpenChanged({ open: true }),
            RequestedClose: () => Message.OpenChanged({ open: false }),
            Picked: ({ value }) =>
              Schema.is(MemberRoleSelection)(value) ? Message.Changed({ roles: value }) : undefined,
            Settled: () => undefined,
          },
          view: (select) =>
            h.div.children(
              SelectLabel(h, select).children(m.roles),
              SelectTrigger(h, select, { class: "w-full min-w-0" })
                .attrs({
                  "aria-invalid": invalid ? "true" : undefined,
                  "aria-describedby": invalid && error ? errorId : undefined,
                })
                .children(SelectValue(h, select), SelectIcon(h, select)),
              SelectPositioner(h, select).children(
                SelectPopup(h, select).children(
                  roles.map(({ value, label }) =>
                    SelectItem(h, select, { value }).children(
                      SelectItemCheckbox(h),
                      SelectItemText(h, select).children(label),
                    ),
                  ),
                ),
              ),
            ),
        }),
        error &&
          h.p
            .attrs({ id: errorId, role: "alert" })
            .class("text-destructive text-sm")
            .children(error),
        h.div.class(classes.actions).children(
          Button(h, {
            props: { type: "submit", disabled: !canSubmitMemberRoles(h.props) },
            loading: pending,
          }).children(m.submit),
        ),
      );
  },
});
