import type {
  LoyaltyReward,
  LoyaltyRules,
  LoyaltyStep,
  LoyaltyTier,
} from "@/domains/loyalty/types";

/**
 * Fixtures du programme LO+ — cahier des charges LMIH v1.0 et prototype
 * « Fidélité LO+ et cartes cadeaux ». Valeurs par défaut à valider avec le
 * client (§10 du cahier : seuil accessoires, bons d'anniversaire).
 */

/** Paliers (§5.2) : seuils sur les achats TTC éligibles des 12 derniers mois. */
export const loyaltyTiers: LoyaltyTier[] = [
  {
    code: "BLEU",
    name: "Bleu",
    icon: "💳",
    minSpendXof: 0,
    thresholdLabel: "Dès l'adhésion",
    multiplier: 1,
    pointsValidityMonths: 12,
    birthdayVoucherXof: 0,
    shipping: "Livraison au tarif standard",
    sav: "Diagnostic payant",
    benefits: [
      "1 point par tranche de 10 000 FCFA d'achats",
      "Points valables 12 mois",
      "Parrainage : 50 points par filleul actif",
      "Support standard",
    ],
  },
  {
    code: "SILVER",
    name: "Silver",
    icon: "🥈",
    minSpendXof: 2_000_000,
    thresholdLabel: "Dès 2 000 000 FCFA d'achats sur 12 mois",
    multiplier: 1.2,
    pointsValidityMonths: 12,
    birthdayVoucherXof: 5000,
    shipping: "Livraison au tarif standard",
    sav: "Accès prioritaire",
    benefits: [
      "Multiplicateur de points ×1,2",
      "Bon d'anniversaire de 5 000 FCFA",
      "Accès prioritaire au SAV",
      "QR de carte personnalisé",
    ],
  },
  {
    code: "GOLD",
    name: "Gold",
    icon: "🥇",
    minSpendXof: 3_000_000,
    thresholdLabel: "Dès 3 000 000 FCFA d'achats sur 12 mois",
    multiplier: 1.5,
    pointsValidityMonths: 24,
    birthdayVoucherXof: 15000,
    shipping: "Livraison offerte à Dakar (zone 1)",
    sav: "Diagnostic gratuit",
    benefits: [
      "Multiplicateur de points ×1,5",
      "Points valables 24 mois",
      "Bon d'anniversaire de 15 000 FCFA",
      "Livraison offerte à Dakar (zone 1)",
      "Diagnostic SAV gratuit, support prioritaire",
    ],
  },
  {
    code: "PLATINUM",
    name: "Platinium",
    icon: "💎",
    minSpendXof: 5_000_000,
    thresholdLabel: "Dès 5 000 000 FCFA d'achats sur 12 mois",
    multiplier: 2,
    pointsValidityMonths: 24,
    birthdayVoucherXof: 30000,
    shipping: "Livraison offerte sans limite",
    sav: "Gratuit, urgence en moins de 24 h",
    benefits: [
      "Multiplicateur de points ×2",
      "Bon d'anniversaire de 30 000 FCFA",
      "Livraison offerte sans limite",
      "SAV gratuit, urgence en moins de 24 h",
      "Conseiller VIP dédié, avant-premières et statut ambassadeur",
    ],
  },
];

export const loyaltySteps: LoyaltyStep[] = [
  {
    id: "adhesion",
    title: "J'adhère gratuitement",
    description:
      "Une seule carte LO+ pour les quatre boutiques, le site, l'application et le SAV. Elle est créée avec votre compte client.",
  },
  {
    id: "cumul",
    title: "Je cumule des points",
    description:
      "1 point par tranche de 10 000 FCFA d'achats, multiplié selon votre palier. Les points sont crédités 24 h après la livraison et le paiement.",
  },
  {
    id: "echange",
    title: "J'échange mes points",
    description:
      "1 point = 100 FCFA : bons d'achat, livraison offerte, diagnostic SAV, accessoires ou contrats LMCARE.",
  },
  {
    id: "parrainage",
    title: "Je parraine mes proches",
    description:
      "50 points pour moi et 20 points pour mon filleul dès son premier achat d'au moins 100 000 FCFA.",
  },
];

/** Règles publiques (§5.1). Modifiables depuis l'administration. */
export const loyaltyRules: LoyaltyRules = {
  pointValueXof: 100,
  trancheXof: 10000,
  referrerPoints: 50,
  refereePoints: 20,
  referralMinPurchaseXof: 100000,
  creditDelayHours: 24,
  note: "Les points sont crédités 24 h après la livraison complète et le paiement de la commande. Ils expirent 12 mois après leur acquisition (24 mois aux paliers Gold et Platinium). Les cartes cadeaux, les frais de livraison et les accessoires de moins de 10 000 FCFA ne rapportent pas de points.",
};

/** Réglages internes du moteur, non exposés sur la route publique. */
export const loyaltyEngineConfig = {
  /** Validité d'un bon d'achat issu d'un échange (bonValiditeMois). */
  voucherValidityMonths: 6,
  /** Alerte d'expiration des points (alerteExpirationJours). */
  expiryAlertDays: 30,
  /** Durée de validité d'un QR dynamique (qrValiditeMin). */
  qrValidityMinutes: 5,
  /** Bonus de partage du code de parrainage, par réseau et par mois (bonPartage). */
  sharePoints: 5,
};

/** Article du catalogue d'échange tel que stocké côté serveur. */
export type LoyaltyCatalogueFixture = LoyaltyReward & { active: boolean };

/** Catalogue d'échange (prototype, CATALOGUE_INIT) — 1 point = 100 FCFA. */
export const loyaltyCatalogue: LoyaltyCatalogueFixture[] = [
  {
    id: "CAT-001",
    icon: "🎫",
    category: "VOUCHER",
    title: "Bon d'achat LO Multimédia",
    description: "Valeur libre, valable 6 mois dans tous les points de vente et sur le site.",
    points: 50,
    stock: null,
    freeValue: true,
    active: true,
  },
  {
    id: "CAT-002",
    icon: "🚚",
    category: "DELIVERY",
    title: "Livraison gratuite Dakar (zone 1)",
    description: "Une livraison à domicile offerte à Dakar (zone 1).",
    points: 50,
    stock: null,
    freeValue: false,
    active: true,
  },
  {
    id: "CAT-003",
    icon: "🛠️",
    category: "SAV",
    title: "Diagnostic SAV offert",
    description: "Diagnostic d'un appareil au centre SAV, sans frais.",
    points: 30,
    stock: null,
    freeValue: false,
    active: true,
  },
  {
    id: "CAT-004",
    icon: "📦",
    category: "ACCESSORY",
    title: "Coque de protection smartphone",
    description: "Coque de protection renforcée, modèle au choix.",
    points: 65,
    stock: 40,
    freeValue: false,
    active: true,
  },
  {
    id: "CAT-005",
    icon: "⚡",
    category: "ACCESSORY",
    title: "Chargeur rapide 25 W",
    description: "Chargeur USB-C rapide 25 W.",
    points: 125,
    stock: 25,
    freeValue: false,
    active: true,
  },
  {
    id: "CAT-006",
    icon: "🎧",
    category: "ACCESSORY",
    title: "Écouteurs Bluetooth",
    description: "Écouteurs sans fil avec boîtier de charge.",
    points: 180,
    stock: 18,
    freeValue: false,
    active: true,
  },
  {
    id: "CAT-007",
    icon: "📡",
    category: "ACCESSORY",
    title: "Enceinte portable",
    description: "Enceinte Bluetooth portable, 10 h d'autonomie.",
    points: 350,
    stock: 10,
    freeValue: false,
    active: true,
  },
  {
    id: "CAT-008",
    icon: "🛡️",
    category: "LMCARE",
    title: "LMCARE Essentiel 12 mois",
    description: "Contrat de protection LMCARE, formule Essentiel, 12 mois.",
    points: 350,
    stock: null,
    freeValue: false,
    active: true,
  },
  {
    id: "CAT-009",
    icon: "🛡️",
    category: "LMCARE",
    title: "LMCARE Premium 12 mois",
    description: "Contrat de protection LMCARE, formule Premium, 12 mois.",
    points: 650,
    stock: null,
    freeValue: false,
    active: true,
  },
  {
    id: "CAT-010",
    icon: "📜",
    category: "WARRANTY",
    title: "Extension de garantie 1 an",
    description: "Une année de garantie supplémentaire sur un produit acheté chez LO.",
    points: 500,
    stock: null,
    freeValue: false,
    active: true,
  },
  {
    id: "CAT-011",
    icon: "💼",
    category: "ACCESSORY",
    title: "Disque dur externe 1 To",
    description: "Disque dur externe USB 3.0, 1 To.",
    points: 420,
    stock: 6,
    freeValue: false,
    active: true,
  },
  {
    id: "CAT-012",
    icon: "🛠️",
    category: "SAV",
    title: "Entretien climatiseur",
    description: "Nettoyage et entretien d'un climatiseur split (suspendu pour la saison).",
    points: 250,
    stock: null,
    freeValue: false,
    active: false,
  },
  {
    id: "CAT-013",
    icon: "🎧",
    category: "ACCESSORY",
    title: "Casque gaming",
    description: "Casque audio avec micro pour consoles et PC.",
    points: 300,
    stock: 0,
    freeValue: false,
    active: true,
  },
];

/** Articles visibles des clients (catalogue public et écran « Échanger »). */
export function activeCatalogue(): LoyaltyReward[] {
  return loyaltyCatalogue.filter((item) => item.active).map(({ active: _active, ...item }) => item);
}

/** Badges (§5.9). */
export const loyaltyBadges = [
  {
    code: "PREMIER_ACHAT",
    label: "Premier achat",
    condition: "Première transaction après inscription",
    points: 5,
    icon: "⭐",
  },
  {
    code: "PROMO_SILVER",
    label: "Promotion Bleu → Silver",
    condition: "Passage au palier Silver",
    points: 10,
    icon: "🥈",
  },
  {
    code: "PROMO_GOLD",
    label: "Promotion Silver → Gold",
    condition: "Passage au palier Gold",
    points: 25,
    icon: "🥇",
  },
  {
    code: "PROMO_PLATINUM",
    label: "Promotion Gold → Platinium",
    condition: "Passage au palier Platinium",
    points: 50,
    icon: "💎",
  },
  {
    code: "PARRAIN_5",
    label: "Parrain de 5",
    condition: "5 filleuls inscrits",
    points: 20,
    icon: "👥",
  },
  {
    code: "PARRAIN_10",
    label: "Parrain de 10",
    condition: "10 filleuls inscrits",
    points: 50,
    icon: "👥",
  },
  {
    code: "STREAK_3",
    label: "Streak 3 mois",
    condition: "Achat 3 mois consécutifs",
    points: 15,
    icon: "⚡",
  },
  {
    code: "STREAK_6",
    label: "Streak 6 mois",
    condition: "Achat 6 mois consécutifs",
    points: 30,
    icon: "⚡",
  },
  {
    code: "STREAK_12",
    label: "Streak 12 mois",
    condition: "Achat 12 mois consécutifs",
    points: 100,
    icon: "⚡",
  },
  {
    code: "AVIS_5",
    label: "Avis certifié ×5",
    condition: "5 avis produits rédigés",
    points: 15,
    icon: "⭐",
  },
  {
    code: "LMCARE",
    label: "Protégé LMCARE",
    condition: "Premier contrat LMCARE souscrit",
    points: 25,
    icon: "🛡️",
  },
  {
    code: "ANNIVERSAIRE",
    label: "Joyeux anniversaire",
    condition: "Achat le jour de son anniversaire (×5 sur cette transaction)",
    points: 0,
    icon: "🎁",
  },
] as const;

/** Défis (§5.9). `target` et `unit` servent au libellé de progression. */
export const loyaltyChallengeDefs = [
  {
    code: "CATS3",
    label: "Achetez 3 catégories différentes",
    reward: "+15 points",
    frequency: "MONTHLY",
    target: 3,
    unit: "catégories",
  },
  {
    code: "FILLEUL1",
    label: "Parrainez 1 nouveau filleul",
    reward: "+50 points",
    frequency: "MONTHLY",
    target: 1,
    unit: "filleul",
  },
  {
    code: "CONV1",
    label: "Convertissez vos points pour la 1ère fois",
    reward: "+10 points",
    frequency: "ONCE",
    target: 1,
    unit: "conversion",
  },
  {
    code: "LMCARE",
    label: "Souscrivez un contrat LMCARE",
    reward: "×2 points sur ce contrat",
    frequency: "ONCE",
    target: 1,
    unit: "contrat",
  },
  {
    code: "DEP500",
    label: "Dépensez 500 000 FCFA en un mois",
    reward: "+30 points",
    frequency: "MONTHLY",
    target: 500000,
    unit: "FCFA",
  },
] as const;

export type LoyaltyChallengeCode = (typeof loyaltyChallengeDefs)[number]["code"];
export type LoyaltyBadgeCode = (typeof loyaltyBadges)[number]["code"];

/** Événements multiplicateurs (cahier §5.4) ; cumul selon la configuration (« max » ou « produit »). */
export const loyaltyEvents = [
  {
    code: "PREMIERE",
    label: "Première transaction",
    multiplier: 2,
    condition: "Première facture valide du client depuis son inscription.",
  },
  {
    code: "ANNIV_JOUR",
    label: "Achat le jour de l'anniversaire",
    multiplier: 5,
    condition: "Date d'achat = date de naissance du client (jour et mois).",
  },
  {
    code: "ANNIV",
    label: "Anniversaire (fenêtre ±7 jours)",
    multiplier: 3,
    condition: "Achat dans les 7 jours avant ou après l'anniversaire, hors jour J.",
  },
  {
    code: "JOURNEE",
    label: "Journée LO+",
    multiplier: 2,
    condition: "Facture émise pendant une campagne « Journée LO+ » active.",
  },
  {
    code: "RANGEMENT",
    label: "Rangement produits",
    multiplier: 1.5,
    condition: "Facture comportant au moins 3 produits ou accessoires.",
  },
  {
    code: "STREAK",
    label: "Streak (4e mois consécutif)",
    multiplier: 1.5,
    condition: "Achat au moins une fois par mois pendant les 3 mois précédents.",
  },
] as const;

/** Couleur de pastille des paliers (prototype, PALIERS.couleur). */
export const TIER_COLORS = {
  BLEU: "#2f5fd0",
  SILVER: "#9ca3af",
  GOLD: "#c7862a",
  PLATINUM: "#8b8f98",
} as const;
