export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface Category {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  imageUrl?: string;
  sortOrder: number;
  children?: Category[];
  /** Produits publiés, sous-catégories comprises (catalogue ERP). */
  productCount?: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  /** Produits publiés de la marque (catalogue ERP). */
  productCount?: number;
  logoUrl?: string;
  description?: string;
  featured?: boolean;
  /** Extension mock, à valider dans le contrat : statut d'agrément affiché (« Partenaire Gold »…). */
  partnerLabel?: string;
  /** Extension mock, à valider dans le contrat : titre SEO de la page /marque/:slug. */
  seoTitle?: string;
}

export interface ProductMedia {
  id: string;
  type: 'image' | 'video';
  url: string;
  isPrimary: boolean;
  sortOrder: number;
  /** Vidéo : image affichée avant la lecture. */
  posterUrl?: string;
  /** Vidéo : titre (lecteur, libellé d'accessibilité). */
  title?: string;
  /** Vidéo : durée en secondes, si connue. */
  durationSeconds?: number;
}

export interface SpecificationItem {
  label: string;
  value: string;
}

export interface SpecificationGroup {
  group: string;
  items: SpecificationItem[];
}

export interface OptionItem {
  id: string;
  label: string;
  code: string;
}

export interface OptionGroup {
  id: string;
  name: string;
  code: string;
  selectionType: 'SINGLE' | 'MULTIPLE';
  required: boolean;
  options: OptionItem[];
}

/**
 * Promotion en cours sur un prix (contrat ERP 1.5.0). Le site l'affiche telle
 * quelle : il ne calcule ni remise, ni pourcentage, ni prix barré.
 */
export interface PricePromotion {
  /** Nom de l'offre, s'il existe. */
  label: string | null;
  /** Fin de l'offre (UTC, ISO 8601), à afficher à l'heure de Dakar ; `null` si non communiquée. */
  endsAt: string | null;
}

export interface ProductVariant {
  id: string;
  sku: string;
  priceDeltaXof: number;
  /** Prix de la variante avant remise (promotion en cours uniquement). */
  compareAtPriceXof?: number;
  /** Remise de la variante envoyée par l'ERP. */
  discountPercent?: number;
  promotion?: PricePromotion | null;
  optionIds: string[];
  stockStatus: StockStatus;
  /** Disponibilité détaillée de la variante (catalogue ERP). */
  availability?: AvailabilityDetail;
  createdAt?: string;
}

export interface ProductAddon {
  id: string;
  name: string;
  addonType: 'ACCESSORY' | 'SERVICE';
  priceXof: number;
  isRequired: boolean;
  /** Nature exacte (catalogue ERP) : licences et stockage s'affichent en sélecteurs. */
  category?: 'LICENCE' | 'STORAGE' | 'ACCESSORY' | 'SERVICE';
  /** Prix avant remise, à afficher barré. */
  compareAtPriceXof?: number;
  /** Remise envoyée par l'ERP (promotion en cours uniquement). */
  discountPercent?: number;
  promotion?: PricePromotion | null;
  description?: string;
}

export interface ServicePlan {
  id: string;
  code: string;
  name: string;
  pricingType: 'FIXED' | 'PERCENTAGE';
  pricingValue: number;
  durationMonths: number;
  isRecommended?: boolean;
}

export interface ShowroomAvailability {
  siteId: string;
  siteName: string;
  stockStatus: StockStatus;
}

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ProductQuestion {
  id: string;
  question: string;
  answer?: string;
  createdAt: string;
}

export interface ProductListItem {
  id: string;
  slug: string;
  name: string;
  brand: {
    id: string;
    name: string;
    slug: string;
  };
  category: {
    id: string;
    name: string;
    slug: string;
  };
  salePriceXof: number;
  compareAtPriceXof?: number;
  primaryImageUrl: string;
  /** Seconde vue pour l'effet de survol des cartes (en attente côté ERP : galerie D1). */
  secondaryImageUrl?: string;
  tags: string[];
  ratingAverage: number;
  ratingCount: number;
  stockStatus: StockStatus;
  /** Disponibilité détaillée (catalogue ERP) — absente des données mock. */
  availability?: AvailabilityDetail;
  /** Remise en pourcentage calculée par l'ERP (arrondie), absente sans remise. */
  discountPercent?: number;
  /** Promotion en cours (contrat 1.5.0) : seule source du prix barré et du badge. */
  promotion?: PricePromotion | null;
  /** Le produit a des variantes : une configuration se choisit sur la fiche avant l'ajout au panier. */
  hasVariants?: boolean;
}

/**
 * Disponibilité détaillée, plus fine que `stockStatus` (3 états) :
 * BACKORDER = sur commande avec délai, UNKNOWN = stock temps réel indisponible
 * (commande vérifiée par l'ERP).
 */
export interface AvailabilityDetail {
  state: "IN_STOCK" | "LOW_STOCK" | "BACKORDER" | "OUT_OF_STOCK" | "UNKNOWN";
  /** Renseignée en stock limité : « Plus que N en stock ». */
  availableQuantity: number | null;
  /** Renseigné sur commande : « Expédié sous N jours ». */
  leadTimeDays: number | null;
}

export interface ProductDetail extends ProductListItem {
  /** Référence fabricant (catalogue ERP). */
  manufacturerReference?: string;
  /** Fil d'Ariane de la catégorie, de la racine à la catégorie du produit (catalogue ERP). */
  breadcrumb?: { name: string; slug: string }[];
  /** Délais de livraison indicatifs affichés sur la fiche (catalogue ERP). */
  deliveryEstimates?: { label: string; delay: string }[];
  shortDescription: string;
  description: string;
  warrantyMonths: number;
  highlights: string[];
  specifications: SpecificationGroup[];
  boxContents: string[];
  media: ProductMedia[];
  optionGroups: OptionGroup[];
  variants: ProductVariant[];
  addons: ProductAddon[];
  servicePlans: ServicePlan[];
  showroomAvailability: ShowroomAvailability[];
  reviews: {
    average: number;
    count: number;
    items: ProductReview[];
  };
  questions: ProductQuestion[];
}

export interface ProductsQueryParams {
  category?: string;
  brand?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  availability?: StockStatus;
  sort?: 'price_asc' | 'price_desc' | 'rating' | 'newest';
  page?: number;
  pageSize?: number;
}

/** Demande de disponibilité : un produit, ou une variante précise. */
export interface AvailabilityRequestItem {
  productId: string;
  variantId?: string;
}

/** Disponibilité temps réel d'un produit (POST /api/v1/products/availability). */
export interface ProductAvailability {
  productId: string;
  variantId: string | null;
  /** false : produit ou variante inconnu — jamais une erreur pour tout le lot. */
  found: boolean;
  stockStatus: StockStatus | null;
  /** Etat détaillé ERP conservé pour le panier (notamment RUPTURE / INCONNUE). */
  availabilityState?: AvailabilityDetail["state"] | null;
  /** Renseignée seulement en stock limité. */
  availableQuantity: number | null;
  /** Renseigné seulement pour un produit sur commande. */
  leadTimeDays: number | null;
}

/**
 * Devise d'affichage fournie par l'ERP (`devisesAffichage` de la configuration
 * du canal). Sert à montrer un **équivalent indicatif** d'un prix en XOF ;
 * panier, frais et paiement restent toujours en XOF.
 */
export interface DisplayCurrency {
  code: string;
  label: string;
  symbol: string;
  /** Combien de XOF vaut une unité de cette devise. */
  rateToXof: number;
}
