type ExpiringInvitation = {
  status: string;
  expiresAt: Date | string;
};

const expirationTime = (invitation: ExpiringInvitation) =>
  new Date(invitation.expiresAt).getTime();

export const isInvitationExpired = (
  invitation: ExpiringInvitation,
  now = Date.now(),
) => invitation.status === "pending" && expirationTime(invitation) <= now;

export const invitationDisplayStatus = (
  invitation: ExpiringInvitation,
  now = Date.now(),
) => (isInvitationExpired(invitation, now) ? "expired" : invitation.status);
