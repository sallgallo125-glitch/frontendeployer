import type { CodeNumeriqueClient, CodeRevele } from "./code-numerique";

/**
 * Données fictives, au format du contrat 1.11.0 (§ 12.4), en attendant
 * la route `GET /clients/moi/codes`. Produits de la boutique, codes inventés :
 * aucun n'est valide. Les champs de licence (`typeLicence`, `nombreAppareils`…)
 * sont ceux demandés à Fadel pour la bibliothèque le 22/10.
 */
const SANS_VALEUR = { valeurFaciale: null, deviseFaciale: null } as const;

export const CODES_NUMERIQUES_FICTIFS: CodeNumeriqueClient[] = [
  {
    id: "code-windows-1",
    commandeReference: "CMD-2026-001503",
    produit: {
      id: "prod-win11-pro",
      designation: "Windows 11 Pro 64 bits",
      slug: "windows-11-pro-64",
      marque: "Microsoft",
      imageUrl: null,
    },
    typeNumerique: "LICENCE_LOGICIELLE",
    plateforme: "WINDOWS",
    edition: "Licence Retail",
    region: "MONDE",
    methodeActivation: "CLE_PRODUIT",
    ...SANS_VALEUR,
    statut: "LIVREE",
    codeMasque: "XXXXX-XXXXX-XXXXX-XXXXX-3V66T",
    achatLe: "2026-10-20T16:40:00Z",
    expireLe: null,
    typeLicence: "RETAIL",
    nombreAppareils: 1,
    dureeMois: null,
    architecture: "64 bits",
    langues: ["Multilingue"],
    urlTelechargement: "https://www.microsoft.com/fr-fr/software-download/windows11",
  },
  {
    id: "code-office-1",
    commandeReference: "CMD-2026-001503",
    produit: {
      id: "prod-office-2021-pro-plus",
      designation: "Office 2021 Professionnel Plus",
      slug: "licence-office-2021-pro-plus",
      marque: "Microsoft",
      imageUrl: null,
    },
    typeNumerique: "LICENCE_LOGICIELLE",
    plateforme: "WINDOWS",
    edition: "Pro Plus",
    region: "MONDE",
    methodeActivation: "CLE_PRODUIT",
    ...SANS_VALEUR,
    statut: "LIVREE",
    codeMasque: "XXXXX-XXXXX-XXXXX-XXXXX-7HQ2K",
    achatLe: "2026-10-20T16:40:00Z",
    expireLe: null,
    typeLicence: "RETAIL",
    nombreAppareils: 1,
    dureeMois: null,
    langues: ["Français"],
  },
  {
    id: "code-kaspersky-1",
    commandeReference: "CMD-2026-001517",
    produit: {
      id: "prod-kaspersky-sos-5",
      designation: "Kaspersky Small Office Security — 1 serveur, 5 PC, 5 mobiles",
      slug: "kaspersky-small-office-security-1-serveur-5-pc-5-mobiles",
      marque: "Kaspersky",
      imageUrl: null,
    },
    typeNumerique: "LICENCE_LOGICIELLE",
    plateforme: "MULTI",
    edition: "Small Office Security",
    region: "AFRIQUE",
    methodeActivation: "CODE",
    ...SANS_VALEUR,
    statut: "LIVREE",
    codeMasque: "XXXXX-XXXXX-XXXXX-M4R8P",
    achatLe: "2026-10-21T09:30:00Z",
    expireLe: "2027-10-21T00:00:00Z",
    typeLicence: "ABONNEMENT",
    nombreAppareils: 11,
    dureeMois: 12,
  },
  {
    id: "code-psn-1",
    commandeReference: "CMD-2026-001482",
    produit: {
      id: "prod-psn-20",
      designation: "Carte PSN 20 €",
      slug: "carte-psn-20-eur",
      marque: "Sony",
      imageUrl: null,
    },
    typeNumerique: "CARTE_CADEAU",
    plateforme: "PS5",
    edition: null,
    region: "FR",
    methodeActivation: "CODE",
    valeurFaciale: 20,
    deviseFaciale: "EUR",
    statut: "LIVREE",
    codeMasque: "XXXX-XXXX-QW2L",
    achatLe: "2026-10-21T10:12:00Z",
    expireLe: null,
  },
  {
    id: "code-apple-1",
    commandeReference: "CMD-2026-001510",
    produit: {
      id: "prod-apple-25",
      designation: "Carte Apple Store 25 €",
      slug: "carte-apple-store-25-eur",
      marque: "Apple",
      imageUrl: null,
    },
    typeNumerique: "CARTE_CADEAU",
    plateforme: null,
    edition: null,
    region: "FR",
    methodeActivation: "CODE",
    valeurFaciale: 25,
    deviseFaciale: "EUR",
    statut: "EN_ATTENTE",
    codeMasque: null,
    achatLe: "2026-10-22T11:05:00Z",
    expireLe: null,
  },
];

const CODES_EN_CLAIR: Record<string, string> = {
  "code-windows-1": "VK7JG-NPHTM-C97JM-9MPGT-3V66T",
  "code-office-1": "NMMKJ-6RK4F-KMJVX-8D9MJ-7HQ2K",
  "code-kaspersky-1": "4B7QZ-1XK2R-9TP3V-M4R8P",
  "code-psn-1": "XP3N-8HTA-QW2L",
};

/** Révélation fictive (même forme que `POST /clients/moi/codes/:id/revelation`). */
export async function revelerCodeFictif(id: string): Promise<CodeRevele> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const code = CODES_EN_CLAIR[id];
  if (!code) throw new Error("CODE_INTROUVABLE");
  return { code, instructionsActivation: null, urlActivation: null, urlTelechargement: null, expireLe: null };
}
