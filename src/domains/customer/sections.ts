/** Sections de l'espace client (master/detail). */
export const ACCOUNT_SECTIONS = [
  { id: "mon-espace", label: "Mon espace", icone: "🏠" },
  { id: "lo-plus", label: "Ma carte LO+", icone: "💳" },
  { id: "cartes-cadeaux", label: "Mes cartes cadeaux", icone: "🎁" },
  { id: "commandes", label: "Mes commandes", icone: "📦" },
  { id: "avis", label: "Mes avis", icone: "⭐" },
  { id: "favoris", label: "Mes favoris", icone: "❤️" },
  { id: "sav", label: "Mes dossiers SAV", icone: "🛠️" },
  { id: "donnees", label: "Données personnelles", icone: "👤" },
] as const;

export type AccountSectionId = (typeof ACCOUNT_SECTIONS)[number]["id"];

export const DEFAULT_SECTION: AccountSectionId = "mon-espace";

export function isAccountSection(value: unknown): value is AccountSectionId {
  return ACCOUNT_SECTIONS.some((s) => s.id === value);
}
