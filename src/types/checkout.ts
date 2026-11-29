export interface DeliveryZone {
  id: string;
  region?: string;
  zoneLabel: string;
  etaText?: string;
  expressAvailable?: boolean;
  freeShippingThresholdXof?: number;
}

export interface DeliveryMethod {
  id?: string;
  code: 'STANDARD' | 'EXPRESS' | 'PICKUP';
  label: string;
  etaText: string;
  icon?: string;
  hint?: string;
}

export interface DeliveryQuoteInput {
  zoneId: string;
  methodId: string;
  cartId: string;
}

export interface DeliveryQuote {
  feeXof: number;
  freeShippingThresholdXof: number;
  etaText: string;
  weightSurchargeXof?: number;
  freeShipping?: boolean;
  totalXof?: number;
  noticeText?: string;
}

export interface AddressInput {
  firstName: string;
  lastName: string;
  phone: string;
  line1: string;
  city: string;
  landmark?: string;
}

/**
 * Carte cadeau présentée au paiement (docs/contrats/lo-plus.md §6). Le
 * serveur contrôle le porteur ; une fois la carte autorisée, seul
 * `authorizationId` est renvoyé aux validations suivantes.
 */
export interface CheckoutGiftCardInput {
  code: string;
  fullName?: string;
  phoneLast4?: string;
  otp?: string;
  authorizationId?: string;
}

export interface CheckoutValidateInput {
  cartId: string;
  deliveryMethodCode: 'STANDARD' | 'EXPRESS' | 'PICKUP';
  zoneId: string;
  address: AddressInput;
  promoCode?: string;
  /** Points LO+ à utiliser (0 ou absent : aucun). */
  pointsToUse?: number;
  giftCard?: CheckoutGiftCardInput;
}

export type PromoStatus = 'APPLIED' | 'INVALID_OR_EXPIRED' | 'NOT_PROVIDED';

/** Paiement en points LO+ : bornes et montant calculés par le serveur. */
export interface CheckoutLoyaltyQuote {
  /** `false` : pas de session, carte bloquée ou solde sous le minimum. */
  eligible: boolean;
  reason: string | null;
  balance: number;
  pointValueXof: number;
  minPoints: number;
  maxPoints: number;
  maxPercent: number;
  pointsApplied: number;
  pointsDiscountXof: number;
  /** Points que la commande rapportera (crédités après le délai de rétractation). */
  pointsToEarn: number;
}

export type CheckoutGiftCardStatus =
  | 'AUTHORIZED'
  | 'IDENTITY_REQUIRED'
  | 'OTP_REQUIRED'
  | 'REJECTED';

export interface CheckoutGiftCardQuote {
  code: string;
  status: CheckoutGiftCardStatus;
  message: string | null;
  balanceXof: number | null;
  /** Montant que la carte réglera une fois le porteur contrôlé. */
  payableXof: number;
  /** Montant effectivement imputé (0 tant que la carte n'est pas autorisée). */
  appliedXof: number;
  balanceAfterXof: number | null;
  validUntil: string | null;
  /** Code de confirmation exigé (carte offerte, montant élevé). */
  otpRequired: boolean;
  /** Pourquoi ce niveau de contrôle, en langage clair. */
  reasons: string[];
  /** Numéro masqué qui reçoit le code de confirmation. */
  otpDestination: string | null;
  attemptsLeft: number | null;
  authorizationId: string | null;
}

export interface CheckoutValidationResult {
  subtotalXof: number;
  promoDiscountXof: number;
  deliveryFeeXof: number;
  /** Montant de la commande, avant points et carte cadeau. */
  totalXof: number;
  promoStatus: PromoStatus;
  loyalty: CheckoutLoyaltyQuote;
  giftCard: CheckoutGiftCardQuote | null;
  giftCardAppliedXof: number;
  /** Reste à régler par le mode de paiement choisi. */
  amountToPayXof: number;
}

/** Envoi du code de confirmation d'une carte cadeau (SMS simulé). */
export interface GiftCardOtpResult {
  destination: string;
  channel: 'SMS';
  validityMinutes: number;
  /** Démonstration uniquement : le texte du SMS, affiché dans un téléphone simulé. */
  demoMessage: string;
}

export type PaymentMethodCode =
  | 'CASH_ON_DELIVERY'
  | 'WAVE'
  | 'ORANGE_MONEY'
  | 'FREE_MONEY'
  | 'CARD';

export interface CreateOrderInput {
  cartId: string;
  deliveryMethodCode: 'STANDARD' | 'EXPRESS' | 'PICKUP';
  zoneId: string;
  address: AddressInput;
  paymentMethod: PaymentMethodCode;
  promoCode?: string;
  pointsToUse?: number;
  giftCardAuthorizationId?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: 'PENDING' | 'CONFIRMED' | 'DELIVERED';
  totalXof: number;
  deliveryFeeXof: number;
  paymentMethod: PaymentMethodCode;
  createdAt: string;
  pointsUsed: number;
  pointsDiscountXof: number;
  giftCardCode: string | null;
  giftCardAppliedXof: number;
  amountToPayXof: number;
  pointsToEarn: number;
}
