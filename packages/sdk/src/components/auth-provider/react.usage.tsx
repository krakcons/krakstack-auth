import {
  KrakstackAuthProvider,
  useKrakstackAuth,
} from "@krak-stack/auth/auth-provider/react";
import { AsyncResult } from "effect/reactivity";

const Account = () => {
  const result = useKrakstackAuth()?.sessionResult;
  const session = result && AsyncResult.isSuccess(result) ? result.value : null;
  return session ? <p>{session.user.email}</p> : null;
};

export const Example = () => (
  <KrakstackAuthProvider loadConfig={false}>
    <Account />
  </KrakstackAuthProvider>
);
