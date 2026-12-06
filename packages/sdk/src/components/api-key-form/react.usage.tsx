import { ApiKeyForm, type ApiKeyFormEvent } from "@krak-stack/auth/api-key-form/react";

export const Example = ({ userId, onEvent }: {
  userId: string;
  onEvent: (event: ApiKeyFormEvent) => void;
}) => <ApiKeyForm scope="user" ownerId={userId} onEvent={onEvent} />;
