/** Modèles du domaine loyalty — programme de fidélité LO+ (cahier des charges LMIH v1.0). */

export type LoyaltyTierCode = "BLEU" | "SILVER" | "GOLD" | "PLATINUM";

/** Palier du programme LO+, attribué selon les achats des 12 derniers mois (§5.2). */
export interface LoyaltyTier {
  code: LoyaltyTierCode;
  name: string;
  icon: string;
  /** Achats TTC éligibles sur 12 mois glissants pour atteindre le palier. */
  minSpendXof: number;
  thresholdLabel: string;
  /** Multiplicateur appliqué aux points de base (1,2 = ×1,2). */
  multiplier: number;
  pointsValidityMonths: number;
  birthdayVoucherXof: number;
  shipping: string;
  sav: string;
  benefits: string[];
}

/** Étape du parcours d'adhésion. */
export interface LoyaltyStep {
  id: string;
  title: string;
  description: string;
}

export type LoyaltyRewardCategory =
  "VOUCHER" | "DELIVERY" | "SAV" | "ACCESSORY" | "LMCARE" | "WARRANTY";

/** Article du catalogue d'échange (§4, écran « Catalogue d'échange »). */
export interface LoyaltyReward {
  id: string;
  icon: string;
  category: LoyaltyRewardCategory;
  title: string;
  /** Coût en points ; pour un bon d'achat à valeur libre, c'est le minimum. */
  points: number;
  description: string;
  /** Stock d'échange restant, `null` = illimité. */
  stock: number | null;
  /** Bon d'achat à valeur libre : le client choisit le nombre de points. */
  freeValue: boolean;
}

/** Règles publiques du programme (§5.1). */
export interface LoyaltyRules {
  pointValueXof: number;
  trancheXof: number;
  referrerPoints: number;
  refereePoints: number;
  referralMinPurchaseXof: number;
  creditDelayHours: number;
  note: string;
}

/** Événement qui multiplie les points d'une facture (§5.3). */
export interface LoyaltyEvent {
  code: string;
  label: string;
  /** 2 = points doublés sur la facture concernée. */
  multiplier: number;
  condition: string;
}

/** Bornes du paiement d'une commande en points (§5.4). */
export interface LoyaltyPointsPayment {
  minPoints: number;
  /** Part maximale d'une facture réglable en points. */
  maxPercent: number;
  pointValueXof: number;
  /** Cumul de plusieurs événements : le meilleur, ou leur produit. */
  combineRule: "max" | "produit";
}

/** Programme servi par GET /v1/loyalty/program. */
export interface LoyaltyProgram {
  tiers: LoyaltyTier[];
  steps: LoyaltyStep[];
  rewards: LoyaltyReward[];
  rules: LoyaltyRules;
  events: LoyaltyEvent[];
  pointsPayment: LoyaltyPointsPayment;
  /** Toujours `null` sur la route publique : l'espace membre passe par /v1/loyalty/me. */
  userAccount: LoyaltyAccount | null;
}

/** Compte fidélité résumé (contrat §9 : reste `null` sur la route publique). */
export interface LoyaltyAccount {
  cardNumber: string;
  memberName: string;
  points: number;
  tierCode: LoyaltyTierCode;
}

/** Résultat de POST /v1/loyalty/simulations (calcul effectué côté serveur). */
export interface LoyaltySimulation {
  points: number;
  tierCode: LoyaltyTierCode;
  tierName: string;
  multiplier: number;
  pointsValueXof: number;
  birthdayVoucherXof: number;
  shipping: string;
  note: string;
}

/** Accusé de réception de POST /v1/loyalty/memberships. */
export interface LoyaltyMembershipReceipt {
  status: string;
  cardNumber: string;
  tierCode: LoyaltyTierCode;
}

/* ---------- Espace membre (extension LO+ du contrat, voir docs/contrats) ---------- */

export type LoyaltyCardStatus = "ACTIVE" | "BLOCKED";

/** GET /v1/loyalty/me — écran « Accueil » de l'application client. */
export interface LoyaltyMember {
  cardNumber: string;
  firstName: string;
  memberName: string;
  cardStatus: LoyaltyCardStatus;
  memberSince: string;
  tier: {
    code: LoyaltyTierCode;
    name: string;
    multiplier: number;
    pointsValidityMonths: number;
    birthdayVoucherXof: number;
    shipping: string;
    sav: string;
  };
  points: number;
  pointsValueXof: number;
  pendingPoints: number;
  expiringPoints: number;
  expiringOn: string | null;
  debtPoints: number;
  progress: {
    spend12mXof: number;
    nextTierName: string | null;
    remainingXof: number;
    percent: number;
  };
}

export type LoyaltyMovementType =
  "CREDIT" | "DEBIT" | "CONVERSION" | "EXPIRATION" | "ADJUSTMENT" | "REGULARIZATION";

export interface LoyaltyMovement {
  id: string;
  date: string;
  type: LoyaltyMovementType;
  label: string;
  points: number;
  balanceAfter: number;
}

export interface LoyaltyPendingCredit {
  id: string;
  label: string;
  points: number;
  creditOn: string;
}

/** GET /v1/loyalty/me/movements */
export interface LoyaltyHistory {
  pending: LoyaltyPendingCredit[];
  movements: LoyaltyMovement[];
}

/** POST /v1/loyalty/me/qr — jeton émis et signé par le serveur. */
export interface LoyaltyQrToken {
  token: string;
  issuedAt: string;
  expiresAt: string;
  validityMinutes: number;
}

export interface LoyaltyExchangeItem extends LoyaltyReward {
  /** Valeur en FCFA du coût (minimum pour un bon à valeur libre). */
  valueXof: number;
  available: boolean;
  /** Raison affichée quand l'échange est impossible. */
  unavailableReason: string | null;
}

/** GET /v1/loyalty/me/exchange */
export interface LoyaltyExchange {
  points: number;
  pointValueXof: number;
  items: LoyaltyExchangeItem[];
}

/** Réponse de POST /v1/loyalty/me/conversions. */
export interface LoyaltyVoucher {
  code: string;
  title: string;
  valueXof: number;
  pointsUsed: number;
  newBalance: number;
  expiresOn: string | null;
}

export type LoyaltyReferralStatus = "REGISTERED" | "ACTIVE";

export interface LoyaltyReferral {
  id: string;
  name: string;
  status: LoyaltyReferralStatus;
  date: string;
  points: number;
}

export const LOYALTY_SHARE_NETWORKS = ["WhatsApp", "Facebook", "Instagram"] as const;
export type LoyaltyShareNetwork = (typeof LOYALTY_SHARE_NETWORKS)[number];

/** GET /v1/loyalty/me/referrals */
export interface LoyaltyReferrals {
  code: string;
  referrerPoints: number;
  refereePoints: number;
  minPurchaseXof: number;
  sharePoints: number;
  shares: { network: LoyaltyShareNetwork; doneThisMonth: boolean }[];
  referrals: LoyaltyReferral[];
  referredBy: string | null;
}

export interface LoyaltyChallenge {
  code: string;
  label: string;
  reward: string;
  frequency: "MONTHLY" | "ONCE";
  done: boolean;
  percent: number;
  progressLabel: string;
}

export interface LoyaltyBadge {
  code: string;
  label: string;
  condition: string;
  points: number;
  icon: string;
  earnedOn: string | null;
}

/** GET /v1/loyalty/me/challenges */
export interface LoyaltyChallenges {
  challenges: LoyaltyChallenge[];
  badges: LoyaltyBadge[];
}
