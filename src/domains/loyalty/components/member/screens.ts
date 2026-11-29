/** Écrans de l'espace LO+ (prototype, mode « Site web » : CNX_SITE_NAV). */
export const MEMBER_SCREENS = [
  { id: "accueil", label: "Accueil" },
  { id: "qr", label: "Mon QR code" },
  { id: "historique", label: "Mes points" },
  { id: "echanger", label: "Échanger" },
  { id: "parrainage", label: "Parrainage" },
  { id: "defis", label: "Défis et badges" },
] as const;

export type MemberScreen = (typeof MEMBER_SCREENS)[number]["id"];
