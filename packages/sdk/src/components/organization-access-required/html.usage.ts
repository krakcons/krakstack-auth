import {
  OrganizationAccessRequired,
  type OrganizationAccessRequiredProps,
} from "@krak-stack/auth/organization-access-required/html";
import type { Html } from "effect/ui/html";

// The host handles sign-out and navigation, and passes its current status in props.
export const organizationAccessScreen = <Msg>(
  h: Html.H<Msg>,
  props: OrganizationAccessRequiredProps,
  requestSwitch: (signInHref: string) => Msg,
) =>
  OrganizationAccessRequired(h, {
    props,
    onEmit: { SwitchRequested: ({ signInHref }) => requestSwitch(signInHref) },
  });
