import { ApiKeysTable } from "@krak-stack/auth/api-keys-table/react";

export const Example = ({ userId }: { userId: string }) =>
  <ApiKeysTable scope="user" ownerId={userId} />;
