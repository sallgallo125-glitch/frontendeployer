/**
 * Contrat BFF ↔ front du tunnel de commande et du suivi (routes
 * /api/v1/checkout/summary et /api/v1/orders*). Montants, frais, totaux,
 * statuts et `cancellable` viennent de l'ERP, jamais recalculés.
 * Types uniquement.
 */
import type { Cart, CartAnomaly } from "./cart";
import type { DeliveryMode, PaymentMode, PickupStore, RegionCode } from "./delivery";

export type OrderStatus =
  | "EN_ATTENTE_PAIEMENT"
  | "PAIEMENT_A_VERIFIER"
  | "EN_ATTENTE_CONFIRMATION"
  | "CONFIRMEE"
  | "EN_PREPARATION"
  | "PRETE_POUR_RETRAIT"
  | "EXPEDIEE"
  | "LIVREE"
  | "ANNULEE"
  | "EXPIREE";

export type PaymentStatus = "EN_ATTENTE" | "A_VERIFIER" | "PAYEE" | "ECHOUEE" | "REMBOURSEE";

/** Destination choisie au récapitulatif et à la commande. */
export interface CheckoutDelivery {
  deliveryMode: DeliveryMode;
  /** Adresse du carnet (LIVRAISON_DOMICILE). */
  addressId?: string | undefined;
  /** Boutique de retrait (RETRAIT_BOUTIQUE). */
  storeId?: string | undefined;
}

/** Récapitulatif validé par l'ERP juste avant de commander. */
export interface CheckoutSummary {
  cart: Cart;
  /** null : frais à confirmer par téléphone (cf. `deliveryFeeToConfirm`). */
  deliveryFeeXof: number | null;
  deliveryFeeToConfirm: boolean;
  /** À renvoyer tel quel en `expectedTotal` à la commande. */
  totalXof: number;
  /** Modes de paiement possibles pour ce mode de livraison et actifs côté ERP. */
  paymentModes: PaymentMode[];
  /** EN_LIGNE : moyens proposés, dans l'ordre d'affichage (vide si EN_LIGNE n'est pas proposé). */
  onlinePaymentMethods: OnlinePaymentMethod[];
}

export interface PlaceOrderRequest extends CheckoutDelivery {
  paymentMode: PaymentMode;
  /** Total affiché au client (CheckoutSummary.totalXof). */
  expectedTotal: number;
  note?: string | undefined;
}

export interface OrderSummary {
  id: string;
  reference: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
  totalXof: number;
  itemCount: number;
  deliveryMode: DeliveryMode;
  /** Seule source du bouton « Annuler » : ne jamais recalculer la règle. */
  cancellable: boolean;
}

export interface OrderLine {
  productId: string;
  variantId: string | null;
  sku: string;
  productName: string;
  variantLabel: string | null;
  quantity: number;
  unitPriceXof: number;
  lineTotalXof: number;
}

/** Adresse figée au moment de la commande (le carnet peut changer depuis). */
export interface OrderAddress {
  recipient: string;
  phone: string;
  region: RegionCode;
  deliveryZone: { code: string; name: string } | null;
  city: string;
  district: string;
  street: string;
  instructions: string | null;
}

export interface OrderEvent {
  status: OrderStatus;
  date: string;
  comment: string | null;
}

export interface Order extends OrderSummary {
  paymentMode: PaymentMode;
  updatedAt: string;
  lines: OrderLine[];
  subtotalXof: number;
  deliveryFeeXof: number | null;
  deliveryFeeToConfirm: boolean;
  /** EN_LIGNE : montant exact à encaisser, et échéance. */
  onlinePaymentAmountXof: number | null;
  onlinePaymentDeadline: string | null;
  delivery: {
    mode: DeliveryMode;
    feeXof: number | null;
    address: OrderAddress | null;
    store: PickupStore | null;
  };
  note: string | null;
  history: OrderEvent[];
}

/** Créée, ou renvoyée telle quelle si la même tentative a été rejouée. */
export interface PlacedOrder {
  order: Order;
  replayed: boolean;
}

/** `details` de TOTAL_MODIFIE : le nouveau total à faire confirmer. */
export interface TotalChangedDetails {
  currentTotalXof: number;
}

/** `details` de COMMANDE_INVALIDE : toutes les anomalies, comme au panier. */
export interface InvalidOrderDetails {
  anomalies: CartAnomaly[];
}

/**
 * `details` de STOCK_INSUFFISANT : stock relu sans cache à la commande.
 * `availableQuantity` vaut `null` quand le stock n'a pas pu être lu (réessayer).
 * `articleId` est l'identifiant de stock de l'ERP, pas celui d'une ligne du panier.
 *
 * Le stock est porté par le produit : les variantes d'un même produit le
 * partagent. `requestedQuantity` est donc le cumul des quantités de toutes les
 * lignes du produit et `availableQuantity` le stock du produit entier.
 * `productId` / `variantId` désignent la première ligne du panier concernée ;
 * absents si l'ERP ne les envoie pas (repli : `articleId`).
 */
export interface InsufficientStockDetails {
  articleId: string;
  /** Produit en cause (toutes ses lignes du panier le sont). */
  productId?: string | undefined;
  /** Variante de la première ligne concernée ; `null` sans variante. */
  variantId?: string | null | undefined;
  requestedQuantity: number;
  availableQuantity: number | null;
}

/**
 * Moyen de paiement en ligne : le client est envoyé sur la page de son
 * prestataire (QR code à scanner, ou application sur téléphone).
 */
export type OnlinePaymentMethod = "WAVE" | "ORANGE_MONEY";

/** Corps de POST …/payment-session. */
export interface PaymentSessionRequest {
  method: OnlinePaymentMethod;
}

/** Moyens de paiement en ligne que le site sait encaisser (GET /api/v1/payments/methods). */
export interface PaymentMethods {
  methods: OnlinePaymentMethod[];
}

/** Session de paiement ouverte chez le prestataire (POST …/payment-session). */
export interface PaymentSession {
  /** Page du prestataire où envoyer le client. */
  paymentUrl: string;
  /** Échéance de l'ERP : au-delà, la commande expire. */
  expiresAt: string;
}
