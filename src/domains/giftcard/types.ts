/** Modèles du domaine giftcard (cartes cadeaux LO Multimédia). */

export type GiftCardFormatCode = "DIGITAL" | "PHYSICAL";
export type GiftCardDeliveryChannel = "EMAIL" | "WHATSAPP" | "SMS" | "SHOWROOM" | "HOME";
/**
 * SUSPENDED : suspendue par le client, réactivable après contrôle d'identité.
 * FROZEN : gelée après trop de contrôles échoués, décision du service client.
 */
export type GiftCardStatus =
  "PENDING" | "ACTIVE" | "USED" | "EXPIRED" | "CANCELLED" | "SUSPENDED" | "FROZEN";

/** Réponse de POST /v1/gift-cards. */
export interface GiftCardOrder {
  id: string;
  code: string;
  amountXof: number;
  beneficiaryName: string;
  format: GiftCardFormatCode;
  deliveryChannel: GiftCardDeliveryChannel;
  status: GiftCardStatus;
  validUntil: string;
  /** Frais de livraison d'une carte physique à domicile (0 sinon). */
  deliveryFeeXof: number;
  totalXof: number;
}

/**
 * Réponse de GET /v1/gift-cards/:code/balance.
 * `giftCardCode`, `giftCardStatus` et `giftCardAppliedXof` sont les champs
 * attendus par le checkout (domaine de Dev A) : ils sont exposés tels quels.
 */
/** Règles publiques servies par GET /v1/gift-cards/config (configuration LO+). */
export interface GiftCardConfig {
  minXof: number;
  maxXof: number;
  stepXof: number;
  messageMaxLength: number;
  validityMonths: number;
  /** Frais de remise d'une carte physique livrée à domicile. */
  homeDeliveryFeeXof: number;
  security: {
    enabled: boolean;
    /** Montant à partir duquel un code de confirmation est exigé. */
    otpThresholdXof: number;
    otpValidityMinutes: number;
    maxAttempts: number;
  };
}

export interface GiftCardBalance {
  giftCardCode: string;
  giftCardStatus: GiftCardStatus;
  giftCardAppliedXof: number;
  amountXof: number;
  balanceXof: number;
  validUntil: string;
}

export interface GiftCardUsage {
  id: string;
  date: string;
  amountXof: number;
  channel: string;
  balanceAfterXof: number;
}

/** Carte du client connecté — GET /v1/gift-cards/mine. */
export interface MyGiftCard {
  id: string;
  code: string;
  amountXof: number;
  balanceXof: number;
  format: GiftCardFormatCode;
  deliveryChannel: GiftCardDeliveryChannel;
  status: GiftCardStatus;
  /** BOUGHT : achetée par le client ; RECEIVED : reçue en cadeau. */
  role: "BOUGHT" | "RECEIVED";
  /** Bénéficiaire (carte achetée) ou acheteur (carte reçue). */
  counterpartName: string | null;
  purchasedOn: string;
  validUntil: string;
  message: string | null;
  usages: GiftCardUsage[];
  /* Actions permises, décidées par le serveur. */
  canSuspend: boolean;
  canReactivate: boolean;
}
