import { Signin } from "@krak-stack/auth/signin/react";

export const Example = () => (
  <Signin sso signInPath="/organization/login" defaultRedirectTo="/organization" />
);
