import { ApiKeyForm, type ApiKeyFormEvent } from "@krak-stack/auth/api-key-form/react";

export const Example = ({ userId, onSubmit }: {
  userId: string;
  onSubmit: (event: Extract<ApiKeyFormEvent, { _tag: "Submit" }>) => void;
}) => <ApiKeyForm scope="user" ownerId={userId} onSubmit={onSubmit} />;
