// Référentiels du portail SAV : étapes, garanties, marques et formats. Ils seront
// remplacés par ceux de l'ERP avec son module SAV (lot 3).

import type {
  CategorieAppareil,
  EspaceConstructeur,
  EtapeSav,
  StatutConstructeur,
  StatutGarantie,
} from "../types";

export const JOUR = 24 * 3600e3;

export const LIBELLES_CONSTRUCTEUR: Record<StatutConstructeur, { libelle: string; classe: string }> = {
  declare: { libelle: "Déclaré au constructeur", classe: "c-mute" },
  accord: { libelle: "Accord constructeur", classe: "c-lo" },
  piece_exp: { libelle: "Pièce expédiée", classe: "c-adn" },
  piece_recue: { libelle: "Pièce reçue", classe: "c-ok" },
  refuse: { libelle: "Refus constructeur", classe: "c-crit" },
  cloture: { libelle: "Clôturé constructeur", classe: "c-ok" },
};

export const SYMPTOMES = [
  "Ne s'allume plus",
  "Écran cassé / noir",
  "Ne charge plus",
  "Batterie",
  "Son / micro",
  "Caméra",
  "Réseau / Wi-Fi",
  "Surchauffe",
  "Clavier / pavé tactile",
  "Impression / bourrage",
  "Logiciel / blocage",
  "Autre",
];
export const CONDITIONS_EXCLUSION = ["Choc / chute", "Contact liquide", "Ouverture par un tiers"];
export const ACCESSOIRES = ["Chargeur", "Câble", "Boîte", "Coque", "Carte SIM", "Télécommande", "Cartouches"];
export const CRENEAUX = ["09h – 11h", "11h – 13h", "14h – 16h", "16h – 18h"];
export const MOYENS_PAIEMENT = ["Wave", "Orange Money", "Free Money", "Carte bancaire"];

/** Tests de diagnostic et de contrôle qualité, par catégorie d'appareil. */
export const TESTS_PAR_CATEGORIE: Record<CategorieAppareil, string[]> = {
  phone: ["Allumage", "Écran / tactile", "Charge", "Batterie", "Son / micro", "Caméras", "Réseau / Wi-Fi", "Boutons"],
  tab: ["Allumage", "Écran / tactile", "Charge", "Batterie", "Son", "Wi-Fi"],
  pc: ["Démarrage / BIOS", "Écran", "Clavier", "Pavé tactile", "Batterie / charge", "Ports USB", "Wi-Fi", "Ventilation"],
  tv: ["Allumage", "Image", "Son", "Télécommande", "HDMI", "Wi-Fi"],
  print: ["Allumage", "Entraînement papier", "Tête d'impression", "Niveaux d'encre", "Scanner", "Wi-Fi / USB"],
  autre: ["Allumage", "Fonction principale"],
};

/** Durée de garantie d'une réparation, en jours. */
export const GARANTIE_REPARATION_JOURS = 90;

export const ETAPES: { cle: EtapeSav; libelle: string; consigne: string }[] = [
  { cle: "brouillon", libelle: "Brouillon", consigne: "Demande enregistrée" },
  { cle: "collecte", libelle: "Collecte", consigne: "Récupération de votre appareil" },
  { cle: "recu", libelle: "Reçu à l'atelier", consigne: "Appareil reçu à l'atelier" },
  { cle: "diagnostic", libelle: "Diagnostic", consigne: "Diagnostic en cours" },
  { cle: "devis", libelle: "Devis", consigne: "Devis en attente de votre accord" },
  { cle: "pieces", libelle: "Commande pièces", consigne: "Pièce commandée" },
  { cle: "reparation", libelle: "Réparation", consigne: "Réparation en cours" },
  { cle: "controle", libelle: "Contrôle qualité", consigne: "Tests de bon fonctionnement" },
  { cle: "pret", libelle: "Prêt", consigne: "Prêt : retrait ou livraison" },
  { cle: "livraison", libelle: "En livraison", consigne: "En cours de livraison" },
  { cle: "cloture", libelle: "Clôturé", consigne: "Remis au client" },
];

export const LIBELLES_GARANTIE: Record<StatutGarantie, { libelle: string; classe: string }> = {
  ok: { libelle: "Sous garantie", classe: "c-ok" },
  hors: { libelle: "Hors garantie", classe: "c-warn" },
  verif: { libelle: "À confirmer", classe: "c-warn" },
  refus: { libelle: "Refusée", classe: "c-crit" },
  pending: { libelle: "En attente", classe: "c-mute" },
};

export const CATEGORIES: Record<CategorieAppareil, string> = {
  phone: "Smartphone",
  pc: "Ordinateur",
  tv: "Téléviseur",
  tab: "Tablette",
  print: "Imprimante",
  autre: "Autre",
};

/** Espaces SAV constructeurs : durées de garantie et circuits de réparation. */
export const ESPACES_CONSTRUCTEURS: Record<string, EspaceConstructeur> = {
  Lenovo: {
    categories: ["pc", "tab"],
    moisGarantie: 12,
    delai: "5 à 10 jours ouvrés",
    circuit: "Dossier ouvert chez Lenovo, pièce expédiée par le constructeur, réparation à l'atelier LMIH.",
    ouTrouverSerie: "Étiquette sous l'ordinateur (S/N, 8 caractères) ou dans le BIOS.",
  },
  Asus: {
    categories: ["pc", "phone", "tab"],
    moisGarantie: 24,
    delai: "7 à 15 jours ouvrés",
    circuit: "Demande RMA Asus, échange de pièce ou d'appareil selon le diagnostic.",
    ouTrouverSerie: "Étiquette au dos (S/N, 12 à 15 caractères) ou carton d'emballage.",
  },
  Epson: {
    categories: ["print"],
    moisGarantie: 12,
    delai: "5 à 12 jours ouvrés",
    circuit: "Diagnostic atelier, accord Epson, remplacement de la pièce ou de l'imprimante.",
    ouTrouverSerie: "Étiquette à l'arrière de l'imprimante (S/N, 10 caractères).",
  },
};

export const MARQUES_PAR_CATEGORIE: Record<CategorieAppareil, string[]> = {
  phone: ["Samsung", "Apple", "Tecno", "Infinix", "Huawei", "Xiaomi", "Itel", "Asus", "Autre"],
  pc: ["Lenovo", "Asus", "HP", "Dell", "Apple", "Autre"],
  tv: ["Samsung", "LG", "Hisense", "TCL", "Autre"],
  tab: ["Samsung", "Apple", "Lenovo", "Asus", "Autre"],
  print: ["Epson", "HP", "Canon", "Autre"],
  autre: ["Autre"],
};

/** Format du numéro de série par marque (hors IMEI). */
export const FORMATS_SERIE: Record<string, { motif: RegExp; aide: string }> = {
  HP: { motif: /^[A-Z0-9]{10}$/, aide: "10 caractères, ex. 5CD3241K7Q" },
  Lenovo: { motif: /^[A-Z0-9]{8}$/, aide: "8 caractères, ex. PF3XK9LM" },
  Dell: { motif: /^[A-Z0-9]{7}$/, aide: "Service Tag, 7 caractères" },
  Apple: { motif: /^[A-Z0-9]{10,12}$/, aide: "10 à 12 caractères" },
  Asus: { motif: /^[A-Z0-9]{12,15}$/, aide: "12 à 15 caractères, ex. R3NRCX0123456" },
  Samsung: { motif: /^[A-Z0-9]{11,15}$/, aide: "11 à 15 caractères" },
  LG: { motif: /^\d{3}[A-Z]{4}[A-Z0-9]{5}$/, aide: "12 caractères, ex. 309RMXY12345" },
  Hisense: { motif: /^[A-Z0-9]{10,20}$/, aide: "10 à 20 caractères" },
  TCL: { motif: /^[A-Z0-9]{10,20}$/, aide: "10 à 20 caractères" },
  Epson: { motif: /^[A-Z0-9]{10}$/, aide: "10 caractères, ex. X5NZ012345" },
  Canon: { motif: /^[A-Z0-9]{8,12}$/, aide: "8 à 12 caractères" },
  Autre: { motif: /^[A-Z0-9-]{6,20}$/, aide: "6 à 20 caractères" },
};

export const NIVEAUX_LM_CARE: { nom: string; taux: number; avantages: string[] }[] = [
  { nom: "Essentiel", taux: 0.09, avantages: ["Extension de garantie 1 an", "Support téléphonique"] },
  { nom: "Standard", taux: 0.11, avantages: ["Extension de garantie", "Support prioritaire", "Check-up annuel"] },
  {
    nom: "Premium",
    taux: 0.165,
    avantages: [
      "Tout Standard",
      "Chutes, liquides, surtensions (franchise 15 à 25 %)",
      "Batterie remplacée sous 70 %",
      "Support 7j/7",
    ],
  },
];
