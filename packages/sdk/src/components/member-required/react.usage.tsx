import { MemberRequired } from "@krak-stack/auth/member-required/react";
import type { ReactNode } from "react";

export const Example = ({
  organizationId,
  children,
}: {
  organizationId: string;
  children: ReactNode;
}) => (
  <MemberRequired organizationId={organizationId}>{children}</MemberRequired>
);
