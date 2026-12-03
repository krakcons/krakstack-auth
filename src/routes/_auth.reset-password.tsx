import { createFileRoute } from "@tanstack/react-router";
import { ResetPassword } from "@krak-stack/auth/reset-password/react";

export const Route = createFileRoute("/_auth/reset-password")({
  component: () => <ResetPassword />,
});
