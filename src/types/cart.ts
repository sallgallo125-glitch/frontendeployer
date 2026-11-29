export interface SelectedOption {
  groupName: string;
  label: string;
}

export interface CartItemAddon {
  id: string;
  name: string;
  priceXof: number;
}

/**
 * Anomalie de panier renvoyée par l'ERP (rupture, quantité insuffisante, variante
 * manquante…). Ce n'est pas une erreur : toutes sont listées, chacune sur sa ligne.
 */
export interface CartAnomaly {
  code: string;
  message: string;
  productId: string | null;
  variantId: string | null;
  details: Record<string, unknown> | null;
}

export interface CartItem {
  id: string;
  productId: string;
  variantId?: string;
  productName: string;
  /** Libellé de la variante choisie (ERP), ex. « 16 Go / 512 Go ». */
  variantLabel?: string | null;
  /** Vide si le lien vers la fiche produit n'a pas pu être retrouvé. */
  productSlug: string;
  imageUrl: string;
  quantity: number;
  /** `null` quand l'ERP ne peut pas donner de prix (produit introuvable…). */
  unitPriceXof: number | null;
  selectedOptions?: SelectedOption[];
  addons?: CartItemAddon[];
  servicePlan?: {
    id: string;
    name: string;
    priceXof: number;
  };
  lineTotalXof: number | null;
  anomalies?: CartAnomaly[];
}

/**
 * Panier : prix, montants et sous-total viennent de l'ERP (POST /commandes/validation),
 * jamais calculés par le site.
 */
export interface Cart {
  id: string;
  items: CartItem[];
  subtotalXof: number;
  itemCount: number;
  /** Faux tant qu'une anomalie empêche de commander. */
  valid?: boolean;
  /** Anomalies qui ne concernent aucune ligne en particulier. */
  anomalies?: CartAnomaly[];
  /** Validité indicative des prix (aucune réservation de stock). */
  validUntil?: string;
  /** Avec une destination (récapitulatif de commande) : frais et total de l'ERP. */
  deliveryFeeXof?: number | null;
  deliveryFeeToConfirm?: boolean;
  totalXof?: number;
}

export interface AddToCartInput {
  productId: string;
  variantId?: string | undefined;
  quantity: number;
  /** Pour l'image et le lien du panier ; le BFF le vérifie auprès de l'ERP. */
  productSlug?: string | undefined;
  addonIds?: string[];
  servicePlanId?: string;
}

export interface UpdateCartItemInput {
  itemId: string;
  quantity: number;
}
