export const guardExample = (locale: "en" | "fr") => ({
  permissions: ["report:read"],
  messages:
    locale === "fr"
      ? {
          read: "Le rapport est visible.",
          publish: "La publication est disponible.",
        }
      : { read: "The report is visible.", publish: "Publishing is available." },
});
