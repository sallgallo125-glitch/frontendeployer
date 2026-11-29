/**
 * Codes numériques livrés au client (jeux, cartes cadeaux, abonnements,
 * licences logicielles). Formes du contrat 1.11.0 (`CONTRAT-API-CMS_v1.md`
 * § 12.4, côté ERP) : en attendant la livraison, données fictives.
 * Le code en clair n'est jamais dans la liste : il s'obtient par révélation.
 */

export type TypeNumerique =
  | "JEU"
  | "DLC"
  | "CARTE_CADEAU"
  | "ABONNEMENT"
  | "MONNAIE_VIRTUELLE"
  | "LICENCE_LOGICIELLE";

export type Plateforme =
  | "PS5"
  | "PS4"
  | "XBOX_SERIES"
  | "XBOX_ONE"
  | "SWITCH"
  | "PC_STEAM"
  | "PC_EPIC"
  | "PC_EA"
  | "PC_UBISOFT"
  | "WINDOWS"
  | "MAC"
  | "MULTI";

/** § 12.3 : `EN_ATTENTE` = paiement non confirmé ou code manquant (24 h) ; `ECHEC` = rien à recevoir (remboursement dû si payé) ; `REVOQUEE` = remboursé. */
export type StatutLivraison = "EN_ATTENTE" | "LIVREE" | "ECHEC" | "REVOQUEE";

export type Region = "MONDE" | "EUROPE" | "AFRIQUE" | "US" | "FR";

export type MethodeActivation = "CODE" | "CLE_PRODUIT" | "COMPTE_FOURNISSEUR" | "LIEN";

export type TypeLicence = "RETAIL" | "OEM" | "ABONNEMENT" | "VOLUME";

/** Un élément de `GET /clients/moi/codes` (un élément par code). */
export interface CodeNumeriqueClient {
  id: string;
  commandeReference: string;
  produit: {
    id: string;
    designation: string;
    slug: string;
    marque: string | null;
    imageUrl: string | null;
  };
  typeNumerique: TypeNumerique;
  plateforme: Plateforme | null;
  edition: string | null;
  region: Region | null;
  methodeActivation: MethodeActivation | null;
  valeurFaciale: number | null;
  deviseFaciale: string | null;
  statut: StatutLivraison;
  /** Ex. « XXXX-XXXX-XXXX-A1B2 » : seuls les 4 derniers caractères sont lisibles ; `null` tant que non attribué. */
  codeMasque: string | null;
  /** Dates ISO. */
  achatLe: string;
  expireLe: string | null;
  // Champs de la fiche (§ 12.2) demandés à Fadel pour la bibliothèque le 22/10 : absents tant qu'il ne les a pas ajoutés.
  classificationAge?: string | null;
  editeur?: string | null;
  typeLicence?: TypeLicence | null;
  nombreAppareils?: number | null;
  /** `null` : licence perpétuelle. */
  dureeMois?: number | null;
  architecture?: string | null;
  langues?: string[];
  urlTelechargement?: string | null;
}

/** Réponse de `POST /clients/moi/codes/:id/revelation` (§ 12.4). */
export interface CodeRevele {
  code: string;
  instructionsActivation: string | null;
  urlActivation: string | null;
  urlTelechargement: string | null;
  expireLe: string | null;
}

export const LIBELLES_REGION: Record<Region, string> = {
  MONDE: "Monde",
  EUROPE: "Europe",
  AFRIQUE: "Afrique",
  US: "États-Unis",
  FR: "France",
};

export const LIBELLES_PLATEFORME: Record<Plateforme, string> = {
  PS5: "PS5",
  PS4: "PS4",
  XBOX_SERIES: "Xbox Series",
  XBOX_ONE: "Xbox One",
  SWITCH: "Switch",
  PC_STEAM: "Steam",
  PC_EPIC: "Epic Games",
  PC_EA: "EA app",
  PC_UBISOFT: "Ubisoft",
  WINDOWS: "Windows",
  MAC: "Mac",
  MULTI: "Multi",
};

/** Famille de couleur du badge de plateforme (classe CSS). */
export function familleBadgePlateforme(plateforme: Plateforme | null): string {
  switch (plateforme) {
    case "PS5":
    case "PS4":
      return "ps";
    case "XBOX_SERIES":
    case "XBOX_ONE":
      return "xbox";
    case "SWITCH":
      return "switch";
    case "WINDOWS":
      return "windows";
    case "PC_STEAM":
    case "PC_EPIC":
    case "PC_EA":
    case "PC_UBISOFT":
      return "pc";
    default:
      return "neutre";
  }
}

export const LIBELLES_STATUT: Record<StatutLivraison, string> = {
  EN_ATTENTE: "En préparation",
  LIVREE: "Livré",
  ECHEC: "Achat non abouti",
  REVOQUEE: "Code annulé",
};

const libelleRegion = (region: Region | null) => (region ? LIBELLES_REGION[region] : null);

const LIBELLES_LICENCE: Record<TypeLicence, string> = {
  RETAIL: "Retail (transférable)",
  OEM: "OEM (liée au premier PC)",
  ABONNEMENT: "Abonnement",
  VOLUME: "Licence en volume",
};

const formatDuree = (mois: number | null | undefined) => {
  if (mois === null || mois === undefined) return "Perpétuelle";
  if (mois % 12 === 0) return mois === 12 ? "1 an" : `${mois / 12} ans`;
  return `${mois} mois`;
};

export const formatValeurFaciale = (valeur: number, devise: string | null | undefined) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: devise ?? "XOF",
    maximumFractionDigits: Number.isInteger(valeur) ? 0 : 2,
  }).format(valeur);

export const formatDateAchat = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));

/** Le mot de l'éditeur : « clé de produit » (Microsoft), « code d'activation » (Kaspersky), « code » (cartes cadeaux). */
export function libelleCode(code: Pick<CodeNumeriqueClient, "typeNumerique" | "methodeActivation">): string {
  const licence = code.typeNumerique === "LICENCE_LOGICIELLE";
  if (code.methodeActivation === "CLE_PRODUIT") return "Clé de produit";
  if (code.methodeActivation === "CODE") return licence ? "Code d'activation" : "Code";
  return licence ? "Clé de produit" : "Code";
}

/** Les informations affichées sous le titre, selon le type de produit. */
export function informationsCode(code: CodeNumeriqueClient): Array<[string, string]> {
  const lignes: Array<[string, string | null | undefined]> = [];
  if (code.typeNumerique === "LICENCE_LOGICIELLE") {
    lignes.push(
      ["Type", code.typeLicence ? LIBELLES_LICENCE[code.typeLicence] : null],
      [
        "Appareils",
        code.nombreAppareils ? `${code.nombreAppareils} appareil${code.nombreAppareils > 1 ? "s" : ""}` : null,
      ],
      ["Durée", formatDuree(code.dureeMois)],
      ["Version", [code.architecture, code.langues?.length ? code.langues.join(", ") : null].filter(Boolean).join(" · ")],
    );
  } else if (code.typeNumerique === "CARTE_CADEAU" || code.typeNumerique === "MONNAIE_VIRTUELLE") {
    lignes.push(
      ["Valeur", code.valeurFaciale ? formatValeurFaciale(code.valeurFaciale, code.deviseFaciale) : null],
      ["Région", libelleRegion(code.region)],
    );
  } else {
    lignes.push(
      ["Plateforme", code.plateforme ? LIBELLES_PLATEFORME[code.plateforme] : null],
      ["Région", libelleRegion(code.region)],
      ["Éditeur", code.editeur],
      ["Âge", code.classificationAge],
    );
  }
  return lignes.filter((ligne): ligne is [string, string] => Boolean(ligne[1]));
}

/**
 * Étapes d'activation par défaut, par plateforme : affichées avant la
 * révélation, remplacées par celles de l'ERP quand il en envoie.
 */
export function guideActivation(code: CodeNumeriqueClient): string[] {
  // La marque et le nom distinguent ce que la plateforme ne dit pas (Office et Windows sont tous deux « WINDOWS »).
  const marque = (code.produit.marque ?? "").toLowerCase();
  const nom = code.produit.designation.toLowerCase();
  if (marque.includes("kaspersky") || nom.includes("kaspersky")) {
    return [
      "Créez ou ouvrez votre compte sur my.kaspersky.com.",
      "Téléchargez l'application Kaspersky sur chaque appareil à protéger.",
      "Saisissez le code d'activation dans l'application (ou ajoutez-le à votre compte).",
    ];
  }
  if (nom.includes("office") || nom.includes("microsoft 365")) {
    return [
      "Rendez-vous sur office.com/setup et connectez-vous avec un compte Microsoft.",
      "Saisissez la clé de produit : la licence est rattachée à votre compte.",
      "Téléchargez et installez Office depuis votre compte, puis ouvrez une application pour terminer.",
    ];
  }
  if (code.typeNumerique === "LICENCE_LOGICIELLE") {
    return [
      "Téléchargez le logiciel depuis le site officiel de l'éditeur.",
      "Windows : Paramètres › Système › Activation › Modifier la clé de produit.",
      "Saisissez la clé : l'activation se fait en ligne.",
    ];
  }
  if (marque.includes("apple") || nom.includes("apple")) {
    return [
      "Sur iPhone ou iPad : App Store › votre photo › « Utiliser une carte cadeau ou un code ».",
      "Sur Mac : App Store › votre nom › « Utiliser une carte cadeau ».",
      "Saisissez le code : le montant est ajouté à votre compte Apple.",
    ];
  }
  if (nom.includes("google play")) {
    return [
      "Ouvrez le Google Play Store sur Android (ou play.google.com/redeem).",
      "Votre photo › « Paiements et abonnements » › « Utiliser un code cadeau ».",
      "Saisissez le code : le montant est ajouté à votre compte Google.",
    ];
  }
  switch (code.plateforme) {
    case "PS5":
    case "PS4":
      return [
        "Ouvrez le PlayStation Store (console ou site web).",
        "Choisissez « Utiliser un code ».",
        "Saisissez le code, puis confirmez.",
      ];
    case "XBOX_SERIES":
    case "XBOX_ONE":
      return [
        "Ouvrez le Microsoft Store ou redeem.microsoft.com.",
        "Choisissez « Utiliser un code ».",
        "Saisissez le code à 25 caractères, puis confirmez.",
      ];
    case "SWITCH":
      return [
        "Ouvrez le Nintendo eShop.",
        "Choisissez « Saisir un code ».",
        "Saisissez le code à 16 caractères, puis confirmez.",
      ];
    case "PC_STEAM":
      return ["Ouvrez Steam.", "Jeux › Activer un produit sur Steam.", "Saisissez le code, puis téléchargez le jeu."];
    default:
      return [
        "Connectez-vous au compte de la plateforme concernée.",
        "Cherchez « Utiliser un code » ou « Activer un produit ».",
        "Saisissez le code, puis confirmez.",
      ];
  }
}
