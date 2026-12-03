import { createFileRoute } from "@tanstack/react-router";
import { TwoFactor } from "@krak-stack/auth/two-factor/react";

export const Route = createFileRoute("/_auth/2fa")({
  component: () => <TwoFactor defaultRedirectTo="/admin" />,
});
