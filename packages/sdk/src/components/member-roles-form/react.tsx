import { React } from "@krak-stack/registry/effect-ui-adapter/react";
import { useKrakstackLocale } from "@krak-stack/registry/krakstack-provider/react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { memberRolesFormClasses as classes } from "./classes.js";
import {
  canSubmitMemberRoles,
  memberRolesFormBehaviours,
  memberRolesFormMessages,
  memberRolesFormOptions,
  MemberRolesFormMessage as Message,
  selectedMemberRoles,
} from "./index.js";
import { MemberRolesFormEvent, type MemberRolesFormProps as SharedProps } from "./schema.js";

export { MemberRolesFormEvent };
export type { MemberRolesFormMessages } from "./schema.js";
export type MemberRolesFormProps = SharedProps & {
  onChange?: (roles: readonly string[]) => void;
  onSubmit: (roles: readonly string[]) => void;
};

const FormModel = React.component(memberRolesFormOptions).make(memberRolesFormBehaviours);

export const MemberRolesForm = ({ onChange, onSubmit, ...props }: MemberRolesFormProps) => {
  const { roles, pending, invalid, error } = props;
  const m = memberRolesFormMessages(useKrakstackLocale(props.locale), props.messages);
  const { model, send } = React.useView(FormModel, props, {
    onEmit: (event) => {
      if (event._tag === "Changed") onChange?.(event.roles);
      if (event._tag === "Submit") onSubmit(event.roles);
    },
  });
  const id = useId();
  return (
    <form
      className={classes.form}
      noValidate
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        send(Message.Submitted());
      }}
    >
      <Field data-invalid={invalid}>
        <FieldLabel htmlFor={id}>{m.roles}</FieldLabel>
        <Select
          multiple
          items={roles}
          value={[...selectedMemberRoles(props, model)]}
          open={model.open && !pending}
          onOpenChange={(open) => send(Message.OpenChanged({ open }))}
          disabled={pending}
          onValueChange={(roles) => send(Message.Changed({ roles }))}
        >
          <SelectTrigger
            id={id}
            aria-invalid={invalid}
            aria-describedby={invalid && error ? `${id}-error` : undefined}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {roles.map(({ label, value }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        {invalid && error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      </Field>
      {!invalid && error && <FieldError>{error}</FieldError>}
      <div className={classes.actions}>
        <Button type="submit" disabled={!canSubmitMemberRoles(props)}>
          {m.submit}
        </Button>
      </div>
    </form>
  );
};
