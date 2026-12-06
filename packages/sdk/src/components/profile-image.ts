export const profileImageSizes = {
  logo: { width: 140, height: 40, suggestedWidth: 350, suggestedHeight: 100 },
  icon: { width: 40, height: 40, suggestedWidth: 512, suggestedHeight: 512 },
};

export const profileImageSizeHint = (locale: string | undefined, width: number, height: number) =>
  locale?.toLowerCase().split("-")[0] === "fr"
    ? `Taille de l’image suggérée : ${width} x ${height}`
    : `Suggested image size: ${width} x ${height}`;
