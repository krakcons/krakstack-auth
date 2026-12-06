import { userButtonMessages } from "../user-button/messages.js";

export const accountPreviewLabel = (locale: "en" | "fr", example: "profile" | "security") =>
  example === "profile"
    ? userButtonMessages(undefined, locale).user_profile_title
    : userButtonMessages(undefined, locale).user_security_title;
