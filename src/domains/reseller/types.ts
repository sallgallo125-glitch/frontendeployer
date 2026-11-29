/**
 * Modèles du domaine reseller — alignés sur 12_OUT_OF_SCOPE_DOMAINS.md §5
 * (espace revendeur) et 02_API_CONTRACTS.md §2/§3 (catalogue, panier).
 * Aucun champ inventé au-delà des réponses simulées.
 */

export interface ResellerProfile {
  companyName: string;
  status: string;
  discountTier: { name: string; discountPercent: number };
}

export interface ResellerProduct {
  id: string;
  slug: string;
  name: string;
  brand: { id: string; name: string; slug: string };
  category: { id: string; name: string; slug: string };
  salePriceXof: number;
  compareAtPriceXof: number | null;
  primaryImageUrl: string;
  tags: string[];
  ratingAverage: number;
  ratingCount: number;
  stockStatus: string;
}

export interface ResellerCartItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  imageUrl: string;
  quantity: number;
  unitPriceXof: number;
  lineTotalXof: number;
}

export interface ResellerCart {
  id: string;
  items: ResellerCartItem[];
  subtotalXof: number;
  itemCount: number;
}

export interface ResellerOrderItem {
  id: string;
  productName: string;
  quantity: number;
  unitPriceXof: number;
}

export interface ResellerOrder {
  id: string;
  orderNumber: string;
  status: string;
  items: ResellerOrderItem[];
  totalXof: number;
  paymentTermsDays: number;
  createdAt: string;
  deliveryMethodCode: string;
  zoneId: string;
  address: string;
}

export interface ResellerOrderReceipt {
  id: string;
  orderNumber: string;
  status: string;
  totalXof: number;
  paymentTermsDays: number;
}

export interface ResellerInvoice {
  id: string;
  invoiceNumber: string;
  orderNumber: string;
  issuedAt: string;
  dueAt: string;
  amountXof: number;
  status: string;
}

export interface ResellerInstallment {
  installmentNumber: number;
  amountXof: number;
  dueAt: string;
  status: string;
}

export interface ResellerCreditLine {
  approvedLimitXof: number;
  paymentTermDays: number;
  status: string;
  installments: ResellerInstallment[];
}

export interface ResellerCreditRequestReceipt {
  id: string;
  /** Toujours « PENDING » : aucune décision n'est simulée. */
  status: string;
}

/** Panier revendeur : identifiant distinct du panier grand public. */
export const RESELLER_CART_ID = "cart-revendeur";

/** Modes de retrait proposés (choix d'interface, codes des réponses simulées). */
export const RESELLER_DELIVERY_METHODS = [
  { code: "PICKUP_SHOWROOM", label: "Retrait au showroom Dakar Plateau" },
  { code: "DELIVERY_DAKAR", label: "Livraison Dakar et banlieue" },
  { code: "DELIVERY_REGIONS", label: "Expédition régions (transporteur)" },
] as const;

/** Zones de livraison proposées (choix d'interface). */
export const RESELLER_ZONES = [
  { id: "z-dakar", label: "Dakar" },
  { id: "z-thies", label: "Thiès" },
  { id: "z-regions", label: "Autres régions" },
] as const;

/** Délais de paiement proposés par la demande de ligne de crédit. */
export const CREDIT_TERM_DAYS = [15, 30, 45, 60] as const;

export const RESELLER_ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente",
  CONFIRMED: "Confirmée",
  SHIPPED: "Expédiée",
  DELIVERED: "Livrée",
  CANCELLED: "Annulée",
};

export const RESELLER_INVOICE_STATUS_LABELS: Record<string, string> = {
  PAID: "Payée",
  DUE: "À échoir",
  OVERDUE: "En retard",
};

export const RESELLER_INSTALLMENT_STATUS_LABELS: Record<string, string> = {
  PAID: "Payée",
  DUE: "À échoir",
  UPCOMING: "À venir",
};

export const CREDIT_LINE_STATUS_LABELS: Record<string, string> = {
  NONE: "Aucune ligne",
  PENDING: "En attente",
  APPROVED: "Approuvée",
  SUSPENDED: "Suspendue",
};

export const STOCK_STATUS_LABELS: Record<string, string> = {
  IN_STOCK: "En stock",
  LOW_STOCK: "Stock limité",
  OUT_OF_STOCK: "Rupture",
};
