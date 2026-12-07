import type { MembersTableMessages, MembersTableProps, MembersTableRow } from "./schema.js";

const defaultMessages = {
  en: {
    caption: "Members",
    user: "Member",
    roles: "Roles",
    joined: "Joined",
    empty: "No members",
    noRoles: "No roles",
  },
  fr: {
    caption: "Membres",
    user: "Membre",
    roles: "Rôles",
    joined: "Date d’adhésion",
    empty: "Aucun membre",
    noRoles: "Aucun rôle",
  },
} as const;

export const membersTableCopy = (locale?: string, overrides?: MembersTableMessages) => {
  const language = locale?.trim().toLowerCase().split("-")[0] === "fr" ? "fr" : "en";
  const defaults = defaultMessages[language];
  return {
    language,
    messages: {
      caption: overrides?.caption ?? defaults.caption,
      user: overrides?.user ?? defaults.user,
      roles: overrides?.roles ?? defaults.roles,
      joined: overrides?.joined ?? defaults.joined,
      empty: overrides?.empty ?? defaults.empty,
      noRoles: overrides?.noRoles ?? defaults.noRoles,
    },
  };
};

export const memberHasAction = (member: MembersTableRow, actionId: string) =>
  member.actionIds?.includes(actionId) ?? false;

export const memberActions = (props: MembersTableProps, member: MembersTableRow) =>
  (props.actions ?? []).filter(({ id }) => memberHasAction(member, id));
