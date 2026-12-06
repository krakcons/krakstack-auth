import { UserProfileForm } from "@krak-stack/auth/user-profile-form/html";
import type { Html } from "effect/ui/html";

export const example = (h: Html.H<never>) =>
  UserProfileForm(h, { props: {} });
